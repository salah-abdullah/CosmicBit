<template>
  <div id="cesiumContainer" style="width: 100%; height: 100vh;"></div>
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

// دالة رسم المدار والقمر الصناعي
function drawEverything(satelliteObj) {
  if (!satelliteObj) return

  viewer.value.entities.removeAll()

  const satrec = satellite.twoline2satrec(
    satelliteObj.tleLine1,
    satelliteObj.tleLine2
  )

  // حساب نقاط المدار
  const startTime = new Date()
  const orbitPositions = []

  for (let i = 0; i <= 100; i += 0.5) {
    const futureTime = new Date(startTime.getTime() + i * 60 * 1000)
    const positionAndVelocity = satellite.propagate(satrec, futureTime)

    if (positionAndVelocity.position) {
      const gmst = satellite.gstime(futureTime)
      const ecef = satellite.eciToEcf(positionAndVelocity.position, gmst)

      orbitPositions.push(
        new Cesium.Cartesian3(ecef.x * 1000, ecef.y * 1000, ecef.z * 1000)
      )
    }
  }

  // رسم المدار
  viewer.value.entities.add({
    name: `${satelliteObj.name} Orbit`,
    polyline: {
      positions: orbitPositions,
      width: 2,
      material: Cesium.Color.CYAN.withAlpha(0.8),
      clampToGround: false
    }
  })

  // رسم القمر الصناعي كنقطة تتحرك
  viewer.value.entities.add({
    name: satelliteObj.name,
    position: new Cesium.CallbackProperty((time) => {
      const jsDate = Cesium.JulianDate.toDate(time)
      const posVel = satellite.propagate(satrec, jsDate)

      if (posVel.position) {
        const gmst = satellite.gstime(jsDate)
        const ecef = satellite.eciToEcf(posVel.position, gmst)

        const cartesian = new Cesium.Cartesian3(ecef.x * 1000, ecef.y * 1000, ecef.z * 1000)

        const cartographic = Cesium.Cartographic.fromCartesian(cartesian)
        emit('position-update', {
          longitude: Cesium.Math.toDegrees(cartographic.longitude),
          latitude: Cesium.Math.toDegrees(cartographic.latitude),
          altitude: cartographic.height
        })

        return cartesian
      }
      return undefined
    }, false),
    point: {
      pixelSize: 10,
      color: Cesium.Color.RED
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

  viewer.value.zoomTo(viewer.value.entities)
}

onMounted(() => {
  viewer.value = new Cesium.Viewer('cesiumContainer', {
    shouldAnimate: true,
    sceneMode: Cesium.SceneMode.SCENE3D,
    animation: false,
    timeline: false,
    infoBox: false,
    selectionIndicator: false,
    baseLayerPicker: true,
    geocoder: false
  })

  viewer.value.clock.shouldAnimate = true
  viewer.value.clock.multiplier = 1

  // أول تحميل، إذا القمر الصناعي موجود
  if (props.selectedSatellite) {
    drawEverything(props.selectedSatellite)
  }
})

// تحديث المدار عند تغيير القمر الصناعي
watch(() => props.selectedSatellite, (newSatellite) => {
  if (newSatellite && viewer.value) {
    drawEverything(newSatellite)
  }
}, { immediate: true })
</script>

<style scoped>
#cesiumContainer {
  margin: 0;
  padding: 0;
  overflow: hidden;
}
</style>
