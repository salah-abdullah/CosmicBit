<template>
  <v-container class="pa-0 fill-height">
    <v-row class="fill-height">
      <v-col cols="12" md="4" class="satellite-panel">
        <v-card flat class="satellite-card">
          <v-card-title class="text-h6">Active Satellites</v-card-title>

          <v-card-text class="satellite-controls">
            <v-text-field
              v-model="search"
              label="Search Satellite"
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              hide-details
              single-line
            />

            <v-alert v-if="errorMessage" type="error" dense class="mt-4">
              {{ errorMessage }}
            </v-alert>
          </v-card-text>

          <div class="satellite-list">
            <v-list v-if="satellites.length > 0">
              <v-list-item
                v-for="sat in filteredSatellites"
                :key="sat.name"
                :title="sat.name"
                @click="selectSatellite(sat)"
              >
                <v-list-item-title>{{ sat.name }}</v-list-item-title>
                <template v-slot:append>
                  <v-btn icon @click.stop="selectSatellite(sat)" size="small">
                    <v-icon>mdi-eye</v-icon>
                  </v-btn>
                </template>
              </v-list-item>
            </v-list>
          </div>

          <v-card-text class="selection-summary">
            <div v-if="selectedSatellite">
              <p><strong>Selected:</strong> {{ selectedSatellite.name }}</p>
            </div>
            <div v-else>
              <p>Select a satellite to show it on the globe.</p>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="8" class="globe-panel">
        <v-card flat class="globe-card">
          <div class="globe-wrapper">
            <CesiumGlobe
              :key="selectedSatellite ? selectedSatellite.name : 'none'"
              :selectedSatellite="selectedSatellite"
              @position-update="handlePositionUpdate"
            />
            <div v-if="!selectedSatellite" class="empty-state-overlay">
              <p>Select a satellite to see the orbit on the globe.</p>
            </div>
          </div>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import CesiumGlobe from '@/components/CesiumGlobe.vue'

const search = ref('')
const satellites = ref([])
const selectedSatellite = ref(null)
const errorMessage = ref('')

const filteredSatellites = computed(() => {
  if (!search.value) return satellites.value
  return satellites.value.filter(sat =>
    sat.name.toLowerCase().includes(search.value.toLowerCase())
  )
})

function parseTleText(text) {
  const lines = text.trim().split('\n')
  const parsed = []

  for (let i = 0; i < lines.length; i += 3) {
    const name = lines[i]?.trim()
    const tle1 = lines[i + 1]?.trim()
    const tle2 = lines[i + 2]?.trim()

    if (name && tle1 && tle2) {
      parsed.push({ name, tle1, tle2, tleLine1: tle1, tleLine2: tle2 })
    }
  }

  return parsed
}

onMounted(async () => {
  const sources = [
    'https://celestrak.org/NORAD/elements/active.txt',
    'https://celestrak.org/NORAD/elements/stations.txt'
  ]

  for (const source of sources) {
    try {
      const res = await fetch(source)
      if (!res.ok) {
        throw new Error(`${res.status} ${res.statusText}`)
      }

      const text = await res.text()
      satellites.value = parseTleText(text)
      // Do not auto-load the globe on page open; wait until the user selects a satellite.
      selectedSatellite.value = null
      errorMessage.value = ''
      return
    } catch (error) {
      console.warn(`Failed to load satellite data from ${source}:`, error)
      if (source === sources[0]) {
        errorMessage.value = 'Active satellite data is temporarily unavailable. Showing station TLEs instead.'
      }
    }
  }

  if (satellites.value.length === 0) {
    errorMessage.value = 'Unable to load satellite TLE data at this time. Please try again later.'
  }
})

function selectSatellite(item) {
  selectedSatellite.value = item
}

function handlePositionUpdate(position) {
  // optional: use the emitted position update if needed
  console.log('Satellite position:', position)
}
</script>

<style scoped>
.satellite-panel {
  height: 100%;
  overflow: hidden;
}

.satellite-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 480px;
}

.satellite-controls {
  padding-bottom: 0;
}

.satellite-list {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 0 16px;
}

.selection-summary {
  padding: 16px;
}

.globe-panel {
  display: flex;
  height: 100%;
}

.globe-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 480px;
  padding: 0;
  overflow: hidden;
  position: relative;
}

.globe-wrapper {
  flex: 1 1 auto;
  min-height: 480px;
  height: 100%;
}

.globe-wrapper > * {
  width: 100%;
  height: 100%;
}

.empty-state-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  color: rgba(255, 255, 255, 0.95);
  padding: 24px;
  text-align: center;
  pointer-events: none;
}
</style>
