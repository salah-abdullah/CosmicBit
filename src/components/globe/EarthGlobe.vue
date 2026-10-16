<template>
  <div class="globe-wrap">
    <div
      ref="container"
      class="globe-container"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerleave="clearHover"
      @click="onClick"
    />
    <!-- Name of the selected satellite, moved every frame by updateLabel() -->
    <div ref="labelEl" class="satellite-label" hidden>{{ selectedSatellite?.name }}</div>

    <ul v-if="showLegend" class="orbit-legend" :aria-label="t('passes.legend')">
      <li v-if="!isRing"><span class="legend-line dashed" style="--c: #b0bec5" /> {{ t('passes.previous') }}</li>
      <li><span class="legend-line" :style="{ '--c': currentOrbitCss }" /> {{ t('passes.current') }}</li>
      <li v-if="!isRing"><span class="legend-line dashed" style="--c: #69f0ae" /> {{ t('passes.next') }}</li>
      <li v-if="settings.showSunlight">
        <span class="legend-line" :style="{ '--c': SHADOW_CSS }" /> {{ t('passes.shadow') }}
      </li>
    </ul>

    <div v-if="settings.showFps" class="fps">{{ t('globe.fps', { count: formatCount(fps) }) }}</div>
    <div class="credit">{{ ESRI_CREDIT }}</div>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Globe from 'globe.gl'
import * as THREE from 'three'
import * as satellite from 'satellite.js'
import { useI18n } from 'vue-i18n'
import { useSettings } from '@/composables/useSettings'
import { orbitPeriodMinutes } from '@/services/stats'
import { sunDirection } from '@/services/sun'
import { ORBIT_PASSES, ringToEcf, sampleOrbitPasses, sampleRing, splitBySunlight } from '@/services/orbitPaths'
import { EARTH_RADIUS_KM, ecfDirectionToScene, ecfKmToScene, isBehindEarth } from '@/utils/globeCoords'
import { createSimClock } from '@/utils/simClock'
import { formatCount } from '@/utils/format'
import { createCatalogLayer } from '@/components/globe/catalogLayer'
import { createOrbitLayer } from '@/components/globe/orbitLayer'
import { dotTexture, glowTexture } from '@/components/globe/globeTextures'
import { createStarfield } from '@/components/globe/starfield'
import { createNightShade } from '@/components/globe/nightShade'

const props = defineProps({
  selectedSatellite: { type: Object, default: null },
  // Optional live layer of many satellites: [{ id, name, tleLine1, tleLine2, color }]
  catalog: { type: Array, default: () => [] },
  // Ids of catalog satellites to draw; null draws all of them
  visibleIds: { type: Set, default: null }
})

// 'select' fires with a NORAD id when a catalog point is clicked.
// 'hover' fires with { id, x, y, width, height } (canvas pixels) over a satellite, or null.
const emit = defineEmits(['select', 'hover'])

const MS_PER_MINUTE = 60000
// The whole Earth in view, from ~20,000 km above 20° N
const EARTH_VIEW = { lat: 20, lng: 0, altitude: 20000 / EARTH_RADIUS_KM }
const RESET_TRANSITION_MS = 1000
const FOCUS_RANGE_KM = 6000
const FOCUS_TRANSITION_MS = 1200
// Re-centre the passes once the satellite has moved a tenth of an orbit from the middle
const PASS_RECENTRE_SHARE = 0.1
// Earth turns ~0.004° per second, so re-rotating the ring and moving the Sun once per
// simulated second is plenty
const RING_REFRESH_MS = 1000
const SUN_REFRESH_MS = 1000
const CLICK_TOLERANCE_PX = 5
const MARKER_PICK_PADDING_PX = 4
const LABEL_OFFSET_PX = 12
const FPS_WINDOW_MS = 1000
const MAX_PIXEL_RATIO = 2
// Scene units: the Earth's radius is 100. The Sun is a glow far beyond every satellite.
const SUN_DISTANCE = 20000
const SUN_SIZE = 1500
// three.js light units, where π is full strength: the map shows its true colours
const AMBIENT_LIGHT = Math.PI

const PASS_COLORS = { past: '#b0bec5', next: '#69f0ae' }
// Orbit parts in Earth's shadow, where the satellite runs on battery power
const SHADOW_CSS = '#7986cb'
const ORBIT_COLORS = { Yellow: '#ffff00', Cyan: '#00ffff', Green: '#00ff00', Magenta: '#ff00ff', White: '#ffffff' }
const QUALITY_SCALES = { Low: 0.5, Medium: 0.75, High: 1 }

// Esri public tile services: no API key required (attribution is mandatory)
const ESRI_TILES = 'https://services.arcgisonline.com/ArcGIS/rest/services'
const ESRI_CREDIT = 'Esri, Maxar, Earthstar Geographics, and the GIS User Community'
const BASE_MAPS = {
  Satellite: { path: 'World_Imagery', maxLevel: 19 },
  Street: { path: 'World_Street_Map', maxLevel: 19 },
  Dark: { path: 'Canvas/World_Dark_Gray_Base', maxLevel: 16 },
  Light: { path: 'Canvas/World_Light_Gray_Base', maxLevel: 16 }
}

const container = ref(null)
const labelEl = ref(null)
const fps = ref(0)

const { t } = useI18n()
const { settings } = useSettings()
const clock = createSimClock(settings.timeSpeed)

// globe.gl and three.js objects stay outside Vue's reactivity
let globe = null
let globeRadius = 100
let catalogLayer = null
let orbitLayer = null
let marker = null // the selected satellite: a single point
let sun = null // { ambient, sprite, nightShade }
let stars = null
let resizeObserver = null
let frameId = null
// The selected satellite and its cached orbit samples
let selected = null // { id, satrec, periodMs, passes, centreMs, ring, ringEpochMs, ringDrawnAtMs }
let isOrbitStale = true
const markerPosition = new THREE.Vector3()
let hasMarker = false
let sunUpdatedAtMs = null
let pointerDown = null
let hoverFrame = null
let hoveredId = null
let fpsFrames = 0
let fpsSince = 0
const projected = new THREE.Vector3()

const isRing = computed(() => settings.orbitStyle === 'ring')
const showLegend = computed(() =>
  Boolean(props.selectedSatellite) && settings.showOrbits && (!isRing.value || settings.showSunlight)
)
const currentOrbitCss = computed(() => orbitColorCss())

function orbitColorCss() {
  return ORBIT_COLORS[settings.orbitColor] ?? ORBIT_COLORS.Yellow
}

// --- Globe look -------------------------------------------------------------

function applyBaseMap() {
  if (!globe) return
  const { path, maxLevel } = BASE_MAPS[settings.baseMap] ?? BASE_MAPS.Satellite
  globe
    .globeTileEngineUrl((x, y, level) => `${ESRI_TILES}/${path}/MapServer/tile/${level}/${y}/${x}`)
    .globeTileEngineMaxLevel(maxLevel)
}

function applyGlobeLook() {
  globe?.showAtmosphere(settings.showAtmosphere).showGraticules(settings.showGrid)
  if (stars) stars.visible = settings.showStars
}

// The map is evenly lit (the brightness setting scales it); day/night lighting adds the
// night shade on top, so the terminator is clear on every base map.
function applyLighting() {
  if (!sun) return
  sun.ambient.intensity = AMBIENT_LIGHT * settings.imageryBrightness
  sun.nightShade.mesh.visible = settings.enableLighting
  sun.sprite.visible = settings.showSun
}

function applyQuality() {
  const scale = QUALITY_SCALES[settings.renderQuality] ?? 1
  globe?.renderer().setPixelRatio(Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio) * scale)
}

function updateSun(nowMs) {
  if (!sun || (sunUpdatedAtMs !== null && Math.abs(nowMs - sunUpdatedAtMs) < SUN_REFRESH_MS)) return
  sunUpdatedAtMs = nowMs
  const date = new Date(nowMs)
  const direction = ecfDirectionToScene(satellite.eciToEcf(sunDirection(date), satellite.gstime(date)))
  sun.nightShade.setSunDirection(direction)
  sun.sprite.position.set(direction.x, direction.y, direction.z).multiplyScalar(SUN_DISTANCE)
}

function createSceneExtras(scene) {
  const ambient = new THREE.AmbientLight(0xffffff)
  globe.lights([ambient])
  const nightShade = createNightShade(globeRadius)
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture('#ffd600'),
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }))
  sprite.scale.setScalar(SUN_SIZE)
  sun = { ambient, sprite, nightShade }

  marker = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({
      size: settings.pointSize,
      sizeAttenuation: false,
      map: dotTexture('#ffff00', '#ff0000'),
      alphaTest: 0.5
    })
  )
  marker.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3))
  marker.frustumCulled = false
  marker.visible = false
  stars = createStarfield()
  scene.add(sprite, marker, stars, nightShade.mesh)
}

function disposeSceneExtras() {
  for (const object of [marker, sun?.sprite, sun?.nightShade.mesh, stars]) {
    if (!object) continue
    object.removeFromParent()
    object.geometry.dispose()
    object.material.map?.dispose()
    object.material.dispose()
  }
  marker = null
  sun = null
  stars = null
}

// --- Selected satellite and its orbit ---------------------------------------

function selectSatellite(sat) {
  selected = null
  hasMarker = false
  isOrbitStale = true
  if (marker) marker.visible = false
  orbitLayer?.setLines([])
  if (!sat) return
  const satrec = satellite.twoline2satrec(sat.tleLine1, sat.tleLine2)
  const periodMin = orbitPeriodMinutes(satrec)
  selected = {
    id: sat.id,
    satrec,
    periodMs: periodMin ? periodMin * MS_PER_MINUTE : null,
    passes: null,
    centreMs: null,
    ring: null,
    ringEpochMs: null,
    ringDrawnAtMs: null
  }
}

// Keeps the satellite near the middle of the current orbit as the clock runs
function updatePasses(nowMs) {
  if (selected.passes && Math.abs(nowMs - selected.centreMs) <= selected.periodMs * PASS_RECENTRE_SHARE) return false
  selected.centreMs = nowMs
  selected.passes = sampleOrbitPasses(selected.satrec, nowMs)
  return true
}

// Drag and Earth's oblateness slowly shift the orbit, so the ring is resampled once per
// revolution; in between it is only rotated with the Earth
function updateRing(nowMs) {
  if (!selected.ring || Math.abs(nowMs - selected.ringEpochMs) > selected.periodMs) {
    selected.ring = sampleRing(selected.satrec, nowMs)
    selected.ringEpochMs = nowMs
  }
  if (selected.ringDrawnAtMs !== null && Math.abs(nowMs - selected.ringDrawnAtMs) < RING_REFRESH_MS) return false
  selected.ringDrawnAtMs = nowMs
  return true
}

// Past and next orbits are thinner and dashed so the current one stands out.
// Pieces in Earth's shadow keep the pass style but switch to the shadow colour.
function toLines(line, pass) {
  const isCurrent = pass === 'current'
  const passColor = isCurrent ? orbitColorCss() : PASS_COLORS[pass]
  return splitBySunlight(line, settings.showSunlight).map(piece => ({
    points: piece.points.map(point => ecfKmToScene(point, globeRadius)),
    color: piece.isSunlit ? passColor : SHADOW_CSS,
    width: isCurrent ? settings.orbitWidth : Math.max(1, settings.orbitWidth - 1),
    isDashed: !isCurrent
  }))
}

function updateOrbits(nowMs) {
  if (!selected?.periodMs || !orbitLayer) return
  const isRingStyle = settings.orbitStyle === 'ring'
  const hasMoved = isRingStyle ? updateRing(nowMs) : updatePasses(nowMs)
  if (!hasMoved && !isOrbitStale) return
  isOrbitStale = false
  orbitLayer.setLines(isRingStyle
    ? toLines(ringToEcf(selected.ring, new Date(nowMs)), 'current')
    : ORBIT_PASSES.flatMap(({ key }) => toLines(selected.passes[key], key)))
}

// Screen position (container pixels) of a scene point, or null when the Earth hides it
function toScreen(point) {
  const camera = globe.camera()
  if (isBehindEarth(camera.position, point, globeRadius)) return null
  projected.copy(point).project(camera)
  if (projected.z > 1) return null
  const { clientWidth: width, clientHeight: height } = container.value
  return { x: ((projected.x + 1) / 2) * width, y: ((1 - projected.y) / 2) * height }
}

function updateLabel() {
  const screen = hasMarker && settings.showLabel ? toScreen(markerPosition) : null
  labelEl.value.hidden = !screen
  if (screen) {
    const offset = settings.pointSize / 2 + LABEL_OFFSET_PX
    labelEl.value.style.transform = `translate(${screen.x}px, ${screen.y - offset}px) translate(-50%, -100%)`
  }
}

function updateMarker(nowMs) {
  hasMarker = false
  if (selected) {
    const date = new Date(nowMs)
    const eci = satellite.propagate(selected.satrec, date)?.position
    const point = eci ? ecfKmToScene(satellite.eciToEcf(eci, satellite.gstime(date)), globeRadius) : null
    if (point) {
      markerPosition.set(point.x, point.y, point.z)
      hasMarker = true
    }
  }
  marker.visible = hasMarker
  if (hasMarker) {
    const attribute = marker.geometry.attributes.position
    markerPosition.toArray(attribute.array)
    attribute.needsUpdate = true
  }
  updateLabel()
}

function countFrame(frameMs) {
  fpsFrames += 1
  if (frameMs - fpsSince < FPS_WINDOW_MS) return
  fps.value = Math.round((fpsFrames * FPS_WINDOW_MS) / (frameMs - fpsSince))
  fpsFrames = 0
  fpsSince = frameMs
}

function tick(frameMs) {
  frameId = requestAnimationFrame(tick)
  const nowMs = clock.nowMs()
  updateMarker(nowMs)
  updateOrbits(nowMs)
  updateSun(nowMs)
  countFrame(frameMs)
}

// --- Camera -----------------------------------------------------------------

function resetView(transitionMs = RESET_TRANSITION_MS) {
  globe?.pointOfView(EARTH_VIEW, transitionMs)
}

// Moves the camera above the satellite
function focusSatellite() {
  if (!globe || !hasMarker) return
  const { lat, lng, altitude } = globe.toGeoCoords(markerPosition)
  globe.pointOfView({ lat, lng, altitude: altitude + FOCUS_RANGE_KM / EARTH_RADIUS_KM }, FOCUS_TRANSITION_MS)
}

defineExpose({ resetView, focusSatellite })

// --- Pointer: hover and click -----------------------------------------------

function pointerPosition(event) {
  const rect = container.value.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top, width: rect.width, height: rect.height }
}

// Catalog points first, then the selected satellite
function satelliteAt({ x, y, width, height }) {
  const catalogId = catalogLayer?.pick(x, y, width, height)
  if (catalogId) return catalogId
  const screen = hasMarker ? toScreen(markerPosition) : null
  const radius = settings.pointSize / 2 + MARKER_PICK_PADDING_PX
  return screen && Math.hypot(screen.x - x, screen.y - y) <= radius ? selected.id : null
}

function hoverAt(position) {
  if (!globe) return
  const id = satelliteAt(position)
  catalogLayer?.setHovered(id)
  container.value.style.cursor = id ? 'pointer' : ''
  if (id === null && hoveredId === null) return
  hoveredId = id
  emit('hover', id ? { id, ...position } : null)
}

// Pick at most once per animation frame
function onPointerMove(event) {
  const position = pointerPosition(event)
  if (hoverFrame) cancelAnimationFrame(hoverFrame)
  hoverFrame = requestAnimationFrame(() => {
    hoverFrame = null
    hoverAt(position)
  })
}

function clearHover() {
  if (hoverFrame) cancelAnimationFrame(hoverFrame)
  hoverFrame = null
  catalogLayer?.setHovered(null)
  if (hoveredId !== null) emit('hover', null)
  hoveredId = null
}

function onPointerDown(event) {
  pointerDown = { x: event.clientX, y: event.clientY }
}

// Clicking a catalog point selects it; dragging the globe does not
function onClick(event) {
  if (!pointerDown || Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > CLICK_TOLERANCE_PX) return
  const { x, y, width, height } = pointerPosition(event)
  const id = catalogLayer?.pick(x, y, width, height)
  if (id) emit('select', id)
}

// --- Catalog layer ----------------------------------------------------------

// The catalog layer is created only when a page passes satellites to show
function syncCatalog() {
  if (!globe) return
  if (props.catalog.length === 0) {
    catalogLayer?.destroy()
    catalogLayer = null
    return
  }
  catalogLayer ??= createCatalogLayer({
    scene: globe.scene(),
    camera: globe.camera(),
    globeRadius,
    getTimeMs: clock.nowMs
  })
  catalogLayer.setSatellites(props.catalog)
  syncCatalogVisibility()
}

// The selected satellite is drawn by its own marker, so its catalog point is hidden
function syncCatalogVisibility() {
  const selectedId = props.selectedSatellite?.id
  const visible = props.visibleIds
  catalogLayer?.setVisible(id => id !== selectedId && (!visible || visible.has(id)))
}

// --- Lifecycle --------------------------------------------------------------

function resize() {
  const { clientWidth: width, clientHeight: height } = container.value
  if (!globe || !width || !height) return
  globe.width(width).height(height)
  orbitLayer.setResolution(width, height)
}

onMounted(() => {
  globe = new Globe(container.value, { animateIn: false })
    .backgroundColor('#000000')
    // The app does its own picking; globe.gl's per-frame hover raycasting is not needed
    .enablePointerInteraction(false)
  globeRadius = globe.getGlobeRadius()
  createSceneExtras(globe.scene())
  orbitLayer = createOrbitLayer(globe.scene())
  orbitLayer.setVisible(settings.showOrbits)

  applyBaseMap()
  applyGlobeLook()
  applyLighting()
  applyQuality()

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container.value)
  resize()
  // Frame the whole Earth once; the camera is not moved when the satellite changes
  resetView(0)

  selectSatellite(props.selectedSatellite)
  syncCatalog()
  frameId = requestAnimationFrame(tick)
})

watch(() => props.catalog, syncCatalog)
watch(() => [props.visibleIds, props.selectedSatellite?.id], syncCatalogVisibility)
watch(() => props.selectedSatellite, selectSatellite)

watch(() => settings.baseMap, applyBaseMap)
watch(() => [settings.showAtmosphere, settings.showGrid, settings.showStars], applyGlobeLook)
watch(() => [settings.enableLighting, settings.imageryBrightness, settings.showSun], applyLighting)
watch(() => settings.renderQuality, applyQuality)
watch(() => settings.timeSpeed, speed => clock.setSpeed(speed))
watch(() => settings.showOrbits, isVisible => orbitLayer?.setVisible(isVisible))
watch(() => settings.pointSize, (size) => {
  if (marker) marker.material.size = size
})
// These change the orbit lines, which are redrawn on the next frame
watch(() => [settings.orbitColor, settings.orbitWidth, settings.orbitStyle, settings.showSunlight], () => {
  isOrbitStale = true
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frameId)
  clearHover()
  resizeObserver?.disconnect()
  catalogLayer?.destroy()
  catalogLayer = null
  orbitLayer?.destroy()
  orbitLayer = null
  disposeSceneExtras()
  if (globe) {
    const renderer = globe.renderer()
    globe.controls().dispose()
    globe._destructor()
    // Free the WebGL context; browsers only allow a handful at once
    renderer.dispose()
    renderer.forceContextLoss()
  }
  globe = null
})
</script>

<style scoped>
.globe-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000;
}

.globe-container {
  width: 100%;
  height: 100%;
}

.satellite-label {
  position: absolute;
  top: 0;
  left: 0;
  color: #fff;
  font: 600 0.95rem sans-serif;
  white-space: nowrap;
  text-shadow: 0 0 3px #000, 0 0 3px #000, 0 0 6px #000;
  pointer-events: none;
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

.fps {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font: 0.75rem monospace;
  pointer-events: none;
}

.credit {
  position: absolute;
  left: 8px;
  bottom: 6px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.65rem;
  text-shadow: 0 0 2px #000;
  pointer-events: none;
}
</style>
