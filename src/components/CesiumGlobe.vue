<template>
  <div id="cesiumContainer" style="width: 100%; height: 100%;"></div>
</template>

<script setup>
import { onMounted, ref, watch, defineProps, defineEmits } from 'vue'
import * as Cesium from 'cesium'
import * as satellite from 'satellite.js'
import 'cesium/Build/Cesium/Widgets/widgets.css'

const props = defineProps({
  selectedSatellite: Object
})

const emit = defineEmits(['position-update'])

const viewer = ref(null)
//draw the satellite and its orbit on the globe
function drawEverything(satelliteObj) {
  if (!satelliteObj) return

  viewer.value.entities.removeAll()

  const satrec = satellite.twoline2satrec(
    satelliteObj.tleLine1,
    satelliteObj.tleLine2
  )

  // calculat the orbit positions for the next 100 minutes
  const startTime = new Date()
  const orbitPositions = []

  for (let i = 0; i <= 100; i += 0.5) {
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
    viewer.value.entities.add({
      name: `${satelliteObj.name} Orbit`,
      polyline: {
        positions: orbitPositions,
        width: 4,
        material: Cesium.Color.YELLOW.withAlpha(0.9),
        depthFailMaterial: new Cesium.PolylineDashMaterialProperty({
          color: Cesium.Color.ORANGE.withAlpha(0.5)
        }),
        clampToGround: false
      }
    })
  }

  const satelliteEntity = viewer.value.entities.add({
    name: satelliteObj.name,
    position: new Cesium.CallbackProperty((time) => {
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
          emit('position-update', {
            longitude: Cesium.Math.toDegrees(cartographic.longitude),
            latitude: Cesium.Math.toDegrees(cartographic.latitude),
            altitude: cartographic.height
          })

          return cartesian
        }
      }
      return undefined
    }, false),
    point: {
      pixelSize: 14,
      color: Cesium.Color.YELLOW,
      outlineColor: Cesium.Color.RED,
      outlineWidth: 2
    },
    label: {
      text: satelliteObj.name,
      font: '14pt sans-serif',
      fillColor: Cesium.Color.WHITE,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      outlineWidth: 2,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      pixelOffset: new Cesium.Cartesian2(0, -20)
    }
  })

  if (orbitPositions.length > 0) {
    const boundingSphere = Cesium.BoundingSphere.fromPoints(orbitPositions)
    viewer.value.camera.lookAtTransform(Cesium.Matrix4.IDENTITY)
    viewer.value.camera.flyToBoundingSphere(boundingSphere, {
      duration: 1.5,
      offset: new Cesium.HeadingPitchRange(0, -Math.PI / 4, boundingSphere.radius * 2)
    })
  } else {
    const satellitePosition = satelliteEntity.position.getValue(new Cesium.JulianDate())
    if (satellitePosition) {
      viewer.value.camera.lookAtTransform(Cesium.Matrix4.IDENTITY)
      viewer.value.camera.flyTo({
        destination: satellitePosition,
        orientation: {
          heading: Cesium.Math.toRadians(0),
          pitch: Cesium.Math.toRadians(-45),
          roll: 0
        },
        duration: 1.5
      })
    }
  }

  viewer.value.scene.requestRender()
}

onMounted(() => {
  viewer.value = new Cesium.Viewer('cesiumContainer', {
    shouldAnimate: true,
    sceneMode: Cesium.SceneMode.SCENE3D,
    animation: false,
    timeline: false,
    infoBox: false,
    selectionIndicator: false,
    baseLayerPicker: false,
    geocoder: false,
    terrainProvider: new Cesium.EllipsoidTerrainProvider()
  })

  const imageryProvider = new Cesium.UrlTemplateImageryProvider({
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    subdomains: ['a', 'b', 'c'],
    credit: 'OpenStreetMap'
  })

  viewer.value.imageryLayers.removeAll()
  viewer.value.imageryLayers.addImageryProvider(imageryProvider)

  viewer.value.scene.globe.show = true
  viewer.value.scene.globe.enableLighting = true
  viewer.value.scene.globe.showGroundAtmosphere = true
  viewer.value.scene.globe.baseColor = Cesium.Color.WHITE
  viewer.value.scene.backgroundColor = Cesium.Color.BLACK

  viewer.value.clock.shouldAnimate = true
  viewer.value.clock.multiplier = 1

  // Reset camera transform and force a render after viewer creation
  viewer.value.camera.lookAtTransform(Cesium.Matrix4.IDENTITY)
  viewer.value.scene.requestRender()
  if (viewer.value.resize) {
    viewer.value.resize()
  }

  if (props.selectedSatellite) {
    drawEverything(props.selectedSatellite)
  }
})

// update the globe whenever a new satellite is selected
watch(() => props.selectedSatellite, (newSatellite) => {
  if (newSatellite && viewer.value) {
    drawEverything(newSatellite)
  }
}, { immediate: true })
</script>

<style scoped>
#cesiumContainer {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
}
</style>
