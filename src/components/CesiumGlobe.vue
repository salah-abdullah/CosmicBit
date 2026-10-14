<template>
  <div ref="container" class="cesium-container"></div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import * as Cesium from 'cesium'
import * as satellite from 'satellite.js'
import 'cesium/Build/Cesium/Widgets/widgets.css'
import { useSettings } from '@/composables/useSettings'

const props = defineProps({
  selectedSatellite: Object
})

const emit = defineEmits(['position-update'])

const POSITION_EMIT_INTERVAL_MS = 1000
const EARTH_VIEW_HEIGHT_M = 20000000

const container = ref(null)
// shallowRef: Cesium objects must not be wrapped in Vue reactive proxies
const viewer = shallowRef(null)
let lastEmitAt = 0
let orbitEntity = null
let satelliteEntity = null
let cachedTime = null
let cachedPosition = null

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
  if (orbitEntity) {
    orbitEntity.show = settings.showOrbits
    orbitEntity.polyline.width = settings.orbitWidth
    orbitEntity.polyline.material = orbitColor().withAlpha(0.9)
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

//draw the satellite and its orbit on the globe
function drawEverything(satelliteObj) {
  if (!satelliteObj) return

  viewer.value.entities.removeAll()
  orbitEntity = null
  satelliteEntity = null
  cachedTime = null
  cachedPosition = null

  const satrec = satellite.twoline2satrec(
    satelliteObj.tleLine1,
    satelliteObj.tleLine2
  )

  // calculate the orbit positions for the configured number of minutes
  const startTime = new Date()
  const orbitPositions = []

  for (let i = 0; i <= settings.orbitMinutes; i += 0.5) {
    const futureTime = new Date(startTime.getTime() + i * 60 * 1000)
    const positionAndVelocity = satellite.propagate(satrec, futureTime)

    if (positionAndVelocity.position) {
      const gmst = satellite.gstime(futureTime)
      const ecef = satellite.eciToEcf(positionAndVelocity.position, gmst)

      if (
        Number.isFinite(ecef.x) &&
        Number.isFinite(ecef.y) &&
        Number.isFinite(ecef.z)
      ) {
        orbitPositions.push(
          new Cesium.Cartesian3(ecef.x * 1000, ecef.y * 1000, ecef.z * 1000)
        )
      }
    }
  }

  // draw the orbit and satellite
  if (orbitPositions.length > 0) {
    orbitEntity = viewer.value.entities.add({
      name: `${satelliteObj.name} Orbit`,
      show: settings.showOrbits,
      polyline: {
        positions: orbitPositions,
        width: settings.orbitWidth,
        material: orbitColor().withAlpha(0.9),
        depthFailMaterial: new Cesium.PolylineDashMaterialProperty({
          color: Cesium.Color.ORANGE.withAlpha(0.5)
        }),
        clampToGround: false
      }
    })
  }

  satelliteEntity = viewer.value.entities.add({
    name: satelliteObj.name,
    position: new Cesium.CallbackProperty((time) => {
      // point and label both ask for the position each frame; compute it once
      if (cachedTime && Cesium.JulianDate.equals(cachedTime, time)) return cachedPosition
      const jsDate = Cesium.JulianDate.toDate(time)
      const posVel = satellite.propagate(satrec, jsDate)

      if (posVel.position) {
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
})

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
// the orbit length changes the geometry, so the satellite has to be redrawn
watch(() => settings.orbitMinutes, () => {
  if (props.selectedSatellite && viewer.value) drawEverything(props.selectedSatellite)
})

// update the globe whenever a new satellite is selected
watch(() => props.selectedSatellite, (newSatellite) => {
  if (newSatellite && viewer.value) {
    drawEverything(newSatellite)
  }
})

onBeforeUnmount(() => {
  if (viewer.value && !viewer.value.isDestroyed()) {
    viewer.value.destroy()
  }
  viewer.value = null
})
</script>

<style scoped>
.cesium-container {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
}
</style>
