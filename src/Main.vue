// 📁 src/Main.vue
<template>
  <div id="layout">
    <aside id="sidebar">
      <h2>Satellite Selector</h2>
      <select v-model="selectedName" @change="updateSelected">
        <option v-for="sat in satellites" :key="sat.name" :value="sat.name">
          {{ sat.name }}
        </option>
      </select>
      <p>Longitude: {{ longitude.toFixed(2) }}°</p>
      <p>Latitude: {{ latitude.toFixed(2) }}°</p>
      <p>Altitude: {{ (altitude / 1000).toFixed(2) }} km</p>
    </aside>
    <main id="viewer">
      <CesiumGlobe
        v-if="currentSatellite"
        :selectedSatellite="currentSatellite"
        :key="selectedName"
        @position-update="handlePositionUpdate"
      />
    </main>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import CesiumGlobe from './components/CesiumGlobe.vue'

const satellites = ref([])
const selectedName = ref('')

const longitude = ref(0)
const latitude = ref(0)
const altitude = ref(0)

const currentSatellite = computed(() =>
  satellites.value.find(s => s.name === selectedName.value)
)

function updateSelected() {
  // key binding forces DebrisGlobe to re-mount and update orbit
}

function handlePositionUpdate(pos) {
  longitude.value = pos.longitude
  latitude.value = pos.latitude
  altitude.value = pos.altitude
}

onMounted(async () => {
  const response = await fetch('https://celestrak.org/NORAD/elements/stations.txt')
  const tleText = await response.text()
  const lines = tleText.trim().split('\n')

  for (let i = 0; i < lines.length; i += 3) {
    const name = lines[i].trim()
    const tle1 = lines[i + 1]?.trim()
    const tle2 = lines[i + 2]?.trim()
    if (tle1 && tle2) {
      satellites.value.push({ name, tleLine1: tle1, tleLine2: tle2 })
    }
  }
  selectedName.value = satellites.value[0]?.name || ''
})
</script>

<style scoped>
#layout {
  display: flex;
  height: 100vh;
}

#sidebar {
  width: 300px;
  background-color: #222;
  color: white;
  padding: 20px;
  overflow-y: auto;
}

#viewer {
  flex-grow: 1;
  position: relative;
  min-height: 100vh;
}
</style>
