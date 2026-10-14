<template>
  <div class="cesium-wrap">
    <div ref="container" class="cesium-container"></div>

    <ul v-if="showLegend" class="orbit-legend" :aria-label="t('passes.legend')">
      <li><span class="legend-line dashed" style="--c: #b0bec5" /> {{ t('passes.previous') }}</li>
      <li><span class="legend-line" :style="{ '--c': currentOrbitCss }" /> {{ t('passes.current') }}</li>
      <li><span class="legend-line dashed" style="--c: #69f0ae" /> {{ t('passes.next') }}</li>
    </ul>
  </div>
</template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import * as Cesium from 'cesium'
import * as satellite from 'satellite.js'
import { useI18n } from 'vue-i18n'
import 'cesium/Build/Cesium/Widgets/widgets.css'
import { useSettings } from '@/composables/useSettings'
import { orbitPeriodMinutes } from '@/services/stats'
import { createCatalogLayer } from '@/components/globe/catalogLayer'

const props = defineProps({
  selectedSatellite: { type: Object, default: null },
  // Optional live layer of many satellites: [{ id, name, tleLine1, tleLine2, color }]
  catalog: { type: Array, default: () => [] },
  // Ids of catalog satellites to draw; null draws all of them
  visibleIds: { type: Set, default: null }
})

// 'select' fires with a NORAD id when a catalog point is clicked.
// 'hover' fires with { id, x, y, width, height } (canvas pixels) over a satellite, or null.
const emit = defineEmits(['position-update', 'select', 'hover'])

const POSITION_EMIT_INTERVAL_MS = 1000
const EARTH_VIEW_HEIGHT_M = 20000000
const KM_TO_M = 1000
const MS_PER_MINUTE = 60000
const RING_SAMPLES = 360
const PASS_SAMPLES_PER_ORBIT = 180
// Re-centre the passes once the satellite has moved a tenth of an orbit from the middle
const PASS_RECENTRE_SHARE = 0.1
// Orbit windows in periods relative to now; they share end points so the line is continuous
const ORBIT_PASSES = [
  { key: 'past', label: 'previous orbit', from: -1.5, to: -0.5 },
  { key: 'current', label: 'current orbit', from: -0.5, to: 0.5 },
  { key: 'next', label: 'next orbit', from: 0.5, to: 1.5 }
]
const PASS_COLORS = {
  past: Cesium.Color.fromCssColorString('#b0bec5'),
  next: Cesium.Color.fromCssColorString('#69f0ae')
}
// Earth turns ~0.004° per second, so re-rotating the ring once per simulated second is plenty
const RING_REFRESH_MS = 1000

const container = ref(null)
// shallowRef: Cesium objects must not be wrapped in Vue reactive proxies
const viewer = shallowRef(null)
let lastEmitAt = 0
let orbitEntities = [] // [{ entity, pass }]
let catalogLayer = null
let hoverHandler = null
let hoverFrame = null
let hoveredId = null
let satelliteEntity = null
let cachedTime = null
let cachedPosition = null

const { t } = useI18n()
const { settings } = useSettings()

// Esri public tile services: no API key required (attribution is mandatory)
const BASE_MAPS = {
  Satellite: {
    url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maximumLevel: 19,
    credit: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  },
  Street: {
    url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    maximumLevel: 19,
    credit: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  },
  Dark: {
    url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    maximumLevel: 16,
    credit: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  },
  Light: {
    url: 'https://services.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    maximumLevel: 16,
    credit: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community'
  }
}

// Rebuilds the imagery stack: the selected base map, plus an optional grid on top.
function applyImagery() {
  if (!viewer.value) return
  const layers = viewer.value.imageryLayers
  layers.removeAll()
  const baseLayer = layers.addImageryProvider(
    new Cesium.UrlTemplateImageryProvider(BASE_MAPS[settings.baseMap] ?? BASE_MAPS.Satellite)
  )
  baseLayer.brightness = settings.imageryBrightness
  if (settings.showGrid) {
    layers.addImageryProvider(new Cesium.GridImageryProvider())
  }
  viewer.value.scene.requestRender()
}

const ORBIT_COLORS = {
  Yellow: Cesium.Color.YELLOW,
  Cyan: Cesium.Color.CYAN,
  Green: Cesium.Color.LIME,
  Magenta: Cesium.Color.MAGENTA,
  White: Cesium.Color.WHITE
}

const QUALITY_SCALES = { Low: 0.5, Medium: 0.75, High: 1 }

const SCENE_MORPHS = {
  '3D': (scene) => scene.morphTo3D(0),
  '2D': (scene) => scene.morphTo2D(0),
  Columbus: (scene) => scene.morphToColumbusView(0)
}

const showLegend = computed(() =>
  Boolean(props.selectedSatellite) && settings.showOrbits && settings.orbitStyle !== 'ring'
)
const currentOrbitCss = computed(() => orbitColor().toCssColorString())

function orbitColor() {
  return ORBIT_COLORS[settings.orbitColor] ?? Cesium.Color.YELLOW
}

// Everything that depends on the viewer's scene or clock rather than on the satellite.
function applyScene() {
  if (!viewer.value) return
  const { scene, clock } = viewer.value
  scene.globe.enableLighting = settings.enableLighting
  scene.skyBox.show = settings.showStars
  scene.sun.show = settings.showSunMoon
  scene.moon.show = settings.showSunMoon
  scene.debugShowFramesPerSecond = settings.showFps
  viewer.value.resolutionScale = QUALITY_SCALES[settings.renderQuality] ?? 1
  clock.multiplier = settings.timeSpeed
  scene.requestRender()
}

function applySceneMode() {
  if (!viewer.value) return
  SCENE_MORPHS[settings.sceneMode]?.(viewer.value.scene)
}

function applySatelliteStyle() {
  for (const { entity, pass } of orbitEntities) {
    entity.show = settings.showOrbits
    entity.polyline.width = orbitWidthFor(pass)
    entity.polyline.material = orbitMaterial(pass)
  }
  if (satelliteEntity) {
    satelliteEntity.point.pixelSize = settings.pointSize
    satelliteEntity.label.show = settings.showLabel
  }
  viewer.value?.scene.requestRender()
}

function applyAtmosphere() {
  if (!viewer.value) return
  const { scene } = viewer.value
  scene.globe.showGroundAtmosphere = settings.showAtmosphere
  scene.skyAtmosphere.show = settings.showAtmosphere
  scene.requestRender()
}

function toCartesian(ecfKm) {
  if (![ecfKm.x, ecfKm.y, ecfKm.z].every(Number.isFinite)) return null
  return new Cesium.Cartesian3(ecfKm.x * KM_TO_M, ecfKm.y * KM_TO_M, ecfKm.z * KM_TO_M)
}

// Earth-fixed positions from `fromPeriods` to `toPeriods` orbits around `centreMs`.
function passPositions(satrec, centreMs, periodMs, fromPeriods, toPeriods) {
  const positions = []
  const steps = Math.round((toPeriods - fromPeriods) * PASS_SAMPLES_PER_ORBIT)
  for (let i = 0; i <= steps; i++) {
    const date = new Date(centreMs + (fromPeriods + i / PASS_SAMPLES_PER_ORBIT) * periodMs)
    const position = satellite.propagate(satrec, date)?.position
    const cartesian = position && toCartesian(satellite.eciToEcf(position, satellite.gstime(date)))
    if (cartesian) positions.push(cartesian)
  }
  return positions
}

// The previous, current and next orbit as paths over the Earth. Each one lands further
// west than the last because the Earth turns underneath; together they read as one
// continuous line with the satellite in the middle of the current orbit.
function orbitPassPositions(satrec) {
  const periodMin = orbitPeriodMinutes(satrec)
  if (!periodMin) return null
  const periodMs = periodMin * MS_PER_MINUTE
  let centreMs = null
  let passes = null

  function passesAt(time) {
    const nowMs = Cesium.JulianDate.toDate(time).getTime()
    // Keep the satellite near the middle of the current orbit as the clock runs
    if (centreMs === null || Math.abs(nowMs - centreMs) > periodMs * PASS_RECENTRE_SHARE) {
      centreMs = nowMs
      passes = Object.fromEntries(
        ORBIT_PASSES.map(({ key, from, to }) => [key, passPositions(satrec, nowMs, periodMs, from, to)])
      )
    }
    return passes
  }

  return Object.fromEntries(
    ORBIT_PASSES.map(({ key }) => [key, new Cesium.CallbackProperty(time => passesAt(time)[key], false)])
  )
}

// The orbit as seen from space: one revolution sampled in the inertial (ECI) frame, which
// is a closed ellipse. Each frame it is rotated into Earth-fixed coordinates for the
// current clock time, so the ring stays still in space while the Earth turns beneath it.
function orbitRingPositions(satrec) {
  const periodMin = orbitPeriodMinutes(satrec)
  if (!periodMin) return null

  let ring = []
  let ringEpochMs = null
  let cachedAtMs = null
  let cached = []

  function sampleRing(epochMs) {
    ring = []
    for (let i = 0; i < RING_SAMPLES; i++) {
      const date = new Date(epochMs + (i / RING_SAMPLES) * periodMin * MS_PER_MINUTE)
      const position = satellite.propagate(satrec, date)?.position
      if (position && [position.x, position.y, position.z].every(Number.isFinite)) ring.push(position)
    }
    ringEpochMs = epochMs
  }

  return new Cesium.CallbackProperty((time) => {
    const date = Cesium.JulianDate.toDate(time)
    const nowMs = date.getTime()
    // Drag and Earth's oblateness slowly shift the orbit, so resample about once per revolution
    if (ringEpochMs === null || Math.abs(nowMs - ringEpochMs) > periodMin * MS_PER_MINUTE) {
      sampleRing(nowMs)
      cachedAtMs = null
    }
    if (cachedAtMs !== null && Math.abs(nowMs - cachedAtMs) < RING_REFRESH_MS) return cached

    const gmst = satellite.gstime(date)
    const positions = ring.map(eci => toCartesian(satellite.eciToEcf(eci, gmst))).filter(Boolean)
    if (positions.length > 1) positions.push(positions[0]) // close the loop
    cachedAtMs = nowMs
    cached = positions
    return cached
  }, false)
}

// Past and next orbits are thinner and dashed so the current one stands out.
function orbitMaterial(pass) {
  if (pass === 'current') return orbitColor().withAlpha(0.95)
  return new Cesium.PolylineDashMaterialProperty({
    color: PASS_COLORS[pass].withAlpha(0.85),
    dashLength: 16
  })
}

function orbitWidthFor(pass) {
  return pass === 'current' ? settings.orbitWidth : Math.max(1, settings.orbitWidth - 1)
}

function addOrbitEntity(name, positions, pass) {
  const entity = viewer.value.entities.add({
    name,
    show: settings.showOrbits,
    polyline: {
      positions,
      width: orbitWidthFor(pass),
      material: orbitMaterial(pass),
      // the part hidden behind the Earth stays faintly visible
      depthFailMaterial: new Cesium.PolylineDashMaterialProperty({
        color: Cesium.Color.WHITE.withAlpha(0.25)
      }),
      clampToGround: false
    }
  })
  orbitEntities.push({ entity, pass })
}

//draw the satellite and its orbit on the globe
function drawEverything(satelliteObj) {
  if (!satelliteObj) return

  viewer.value.entities.removeAll()
  orbitEntities = []
  satelliteEntity = null
  cachedTime = null
  cachedPosition = null

  const satrec = satellite.twoline2satrec(
    satelliteObj.tleLine1,
    satelliteObj.tleLine2
  )

  // draw the orbit(s) and satellite
  if (settings.orbitStyle === 'ring') {
    const ring = orbitRingPositions(satrec)
    if (ring) addOrbitEntity(`${satelliteObj.name} orbit`, ring, 'current')
  } else {
    const passes = orbitPassPositions(satrec)
    if (passes) {
      ORBIT_PASSES.forEach(({ key, label }) => {
        addOrbitEntity(`${satelliteObj.name} ${label}`, passes[key], key)
      })
    }
  }

  satelliteEntity = viewer.value.entities.add({
    name: satelliteObj.name,
    position: new Cesium.CallbackProperty((time) => {
      // point and label both ask for the position each frame; compute it once
      if (cachedTime && Cesium.JulianDate.equals(cachedTime, time)) return cachedPosition
      const jsDate = Cesium.JulianDate.toDate(time)
      const posVel = satellite.propagate(satrec, jsDate)

      if (posVel?.position) {
        const gmst = satellite.gstime(jsDate)
        const ecef = satellite.eciToEcf(posVel.position, gmst)

        if (
          Number.isFinite(ecef.x) &&
          Number.isFinite(ecef.y) &&
          Number.isFinite(ecef.z)
        ) {
          const cartesian = new Cesium.Cartesian3(
            ecef.x * 1000,
            ecef.y * 1000,
            ecef.z * 1000
          )

          const cartographic = Cesium.Cartographic.fromCartesian(cartesian)
          const now = Date.now()
          if (now - lastEmitAt >= POSITION_EMIT_INTERVAL_MS) {
            lastEmitAt = now
            emit('position-update', {
              longitude: Cesium.Math.toDegrees(cartographic.longitude),
              latitude: Cesium.Math.toDegrees(cartographic.latitude),
              altitude: cartographic.height
            })
          }

          cachedTime = Cesium.JulianDate.clone(time, cachedTime)
          cachedPosition = cartesian
          return cartesian
        }
      }
      return undefined
    }, false),
    point: {
      pixelSize: settings.pointSize,
      color: Cesium.Color.YELLOW,
      outlineColor: Cesium.Color.RED,
      outlineWidth: 2
    },
    label: {
      show: settings.showLabel,
      text: satelliteObj.name,
      font: '14pt sans-serif',
      fillColor: Cesium.Color.WHITE,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      outlineWidth: 2,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      pixelOffset: new Cesium.Cartesian2(0, -20)
    }
  })

  viewer.value.scene.requestRender()
}

function resetView() {
  if (!viewer.value) return
  viewer.value.camera.lookAtTransform(Cesium.Matrix4.IDENTITY)
  viewer.value.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(0, 20, EARTH_VIEW_HEIGHT_M)
  })
}

// Moves the camera onto the satellite without changing the zoom direction.
function focusSatellite() {
  if (!viewer.value || !satelliteEntity) return
  viewer.value.flyTo(satelliteEntity, {
    duration: 1.2,
    offset: new Cesium.HeadingPitchRange(0, -Math.PI / 2, 6000000)
  })
}

defineExpose({ resetView, focusSatellite })

onMounted(() => {
  viewer.value = new Cesium.Viewer(container.value, {
    shouldAnimate: true,
    sceneMode: Cesium.SceneMode.SCENE3D,
    animation: false,
    timeline: false,
    infoBox: false,
    selectionIndicator: false,
    baseLayerPicker: false,
    geocoder: false,
    // The app has its own controls (Globe page toolbar, Settings → View mode)
    homeButton: false,
    sceneModePicker: false,
    navigationHelpButton: false,
    terrainProvider: new Cesium.EllipsoidTerrainProvider(),
    // Without this the viewer first requests Cesium ion's default imagery, which needs an API token
    baseLayer: false,
    msaaSamples: 1
  })

  applyImagery()
  applyAtmosphere()

  viewer.value.scene.globe.show = true
  viewer.value.scene.globe.maximumScreenSpaceError = 3
  viewer.value.scene.fog.enabled = false
  viewer.value.scene.globe.baseColor = Cesium.Color.WHITE
  viewer.value.scene.backgroundColor = Cesium.Color.BLACK

  viewer.value.clock.shouldAnimate = true
  applyScene()

  // Frame the whole Earth once; the camera is not moved when the satellite changes
  resetView()
  viewer.value.resize()

  applySceneMode()

  if (props.selectedSatellite) {
    drawEverything(props.selectedSatellite)
  }
  syncCatalog()
  setupHover()
})

// Hover: pick at most once per animation frame, for catalog points and the selected satellite
function hoverAt(screenPosition) {
  if (!viewer.value || viewer.value.isDestroyed()) return
  const picked = viewer.value.scene.pick(screenPosition)
  const isSelectedEntity = Boolean(satelliteEntity) && picked?.id === satelliteEntity
  const id = catalogLayer?.idFromPick(picked) ?? (isSelectedEntity ? props.selectedSatellite?.id : null) ?? null
  catalogLayer?.setHovered(id)
  const canvas = viewer.value.scene.canvas
  canvas.style.cursor = id ? 'pointer' : ''
  if (id === null && hoveredId === null) return
  hoveredId = id
  emit('hover', id
    ? { id, x: screenPosition.x, y: screenPosition.y, width: canvas.clientWidth, height: canvas.clientHeight }
    : null)
}

function clearHover() {
  if (hoverFrame) cancelAnimationFrame(hoverFrame)
  hoverFrame = null
  catalogLayer?.setHovered(null)
  if (hoveredId !== null) emit('hover', null)
  hoveredId = null
}

function setupHover() {
  hoverHandler = new Cesium.ScreenSpaceEventHandler(viewer.value.scene.canvas)
  hoverHandler.setInputAction(({ endPosition }) => {
    const position = Cesium.Cartesian2.clone(endPosition)
    if (hoverFrame) cancelAnimationFrame(hoverFrame)
    hoverFrame = requestAnimationFrame(() => {
      hoverFrame = null
      hoverAt(position)
    })
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE)
  viewer.value.scene.canvas.addEventListener('mouseleave', clearHover)
}

// The catalog layer is created only when a page passes satellites to show
function syncCatalog() {
  if (!viewer.value) return
  if (props.catalog.length === 0) {
    catalogLayer?.destroy()
    catalogLayer = null
    return
  }
  catalogLayer ??= createCatalogLayer(viewer.value, { onSelect: id => emit('select', id) })
  catalogLayer.setSatellites(props.catalog)
  syncCatalogVisibility()
}

// The selected satellite is drawn by its own entity, so its catalog point is hidden
function syncCatalogVisibility() {
  const selectedId = props.selectedSatellite?.id
  const visible = props.visibleIds
  catalogLayer?.setVisible(id => id !== selectedId && (!visible || visible.has(id)))
}

watch(() => props.catalog, syncCatalog)
watch(() => [props.visibleIds, props.selectedSatellite?.id], syncCatalogVisibility)

watch(() => [settings.baseMap, settings.showGrid, settings.imageryBrightness], applyImagery)
watch(() => settings.showAtmosphere, applyAtmosphere)
watch(() => [
  settings.enableLighting, settings.showStars, settings.showSunMoon,
  settings.showFps, settings.renderQuality, settings.timeSpeed
], applyScene)
watch(() => settings.sceneMode, applySceneMode)
watch(() => [
  settings.showOrbits, settings.orbitColor, settings.orbitWidth,
  settings.pointSize, settings.showLabel
], applySatelliteStyle)
// the orbit style changes the geometry, so the satellite has to be redrawn
watch(() => settings.orbitStyle, () => {
  if (props.selectedSatellite && viewer.value) drawEverything(props.selectedSatellite)
})

// update the globe whenever a new satellite is selected
watch(() => props.selectedSatellite, (newSatellite) => {
  if (newSatellite && viewer.value) {
    drawEverything(newSatellite)
  }
})

onBeforeUnmount(() => {
  clearHover()
  hoverHandler?.destroy()
  hoverHandler = null
  viewer.value?.scene.canvas.removeEventListener('mouseleave', clearHover)
  catalogLayer?.destroy()
  catalogLayer = null
  if (viewer.value && !viewer.value.isDestroyed()) {
    viewer.value.destroy()
  }
  viewer.value = null
})
</script>

<style scoped>
.cesium-wrap {
  position: relative;
  width: 100%;
  height: 100%;
}

.orbit-legend {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 8px 12px;
  list-style: none;
  border-radius: 12px;
  background: rgba(11, 16, 32, 0.7);
  backdrop-filter: blur(8px);
  color: #fff;
  font-size: 0.75rem;
  pointer-events: none;
}

.orbit-legend li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legend-line {
  width: 22px;
  height: 0;
  border-top: 3px solid var(--c);
}

.legend-line.dashed {
  border-top-style: dashed;
}

.cesium-container {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
}
</style>
