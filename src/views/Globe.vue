<template>
  <div class="globe-layout">
    <aside class="globe-sidebar">
      <h2>Satellite Selector</h2>
      <v-alert v-if="errorMessage" type="error" density="compact" class="my-2">
        {{ errorMessage }}
      </v-alert>
      <v-select
        v-model="selectedId"
        :items="satellites"
        item-title="name"
        item-value="id"
        label="Satellite"
        density="compact"
        hide-details
      />
      <p>Longitude: {{ formatLongitude(position.longitude, settings.coordinateFormat) }}</p>
      <p>Latitude: {{ formatLatitude(position.latitude, settings.coordinateFormat) }}</p>
      <p>Altitude: {{ formatDistance(position.altitude, settings.distanceUnit) }}</p>
    </aside>
    <main class="globe-viewer">
      <CesiumGlobe
        :key="selectedId"
        :selectedSatellite="currentSatellite"
        @position-update="position = $event"
      />
    </main>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted } from 'vue'
import CesiumGlobe from '@/components/CesiumGlobe.vue'
import { loadSatellites } from '@/services/tle'
import { useSettings } from '@/composables/useSettings'
import { formatDistance, formatLatitude, formatLongitude } from '@/utils/format'

const { settings } = useSettings()

const satellites = shallowRef([])
const selectedId = ref('')
const errorMessage = ref('')
const position = ref({ longitude: 0, latitude: 0, altitude: 0 })

const currentSatellite = computed(() =>
  satellites.value.find(sat => sat.id === selectedId.value)
)

onMounted(async () => {
  try {
    // The sidebar only needs a short list, so use the stations feed.
    const { satellites: loaded } = await loadSatellites([
      { url: 'https://celestrak.org/NORAD/elements/stations.txt', key: 'stations' }
    ])
    satellites.value = loaded
    selectedId.value = loaded[0]?.id ?? ''
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Unable to load satellite TLE data at this time. Please try again later.'
  }
})
</script>

<style scoped>
.globe-layout {
  display: flex;
  width: 100%;
  height: 100vh;
  overflow: hidden;
}

.globe-sidebar {
  width: 300px;
  background-color: #222;
  color: white;
  padding: 20px;
  overflow-y: auto;
}

.globe-viewer {
  flex-grow: 1;
  position: relative;
  min-width: 0;
  height: 100%;
  overflow: hidden;
}
</style>
