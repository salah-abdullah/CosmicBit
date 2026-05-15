<template>
  <v-container class="pa-0 fill-height">
    <v-row class="fill-height">
      <v-col cols="12" md="4" class="satellite-panel">
        <v-card title="Active Satellites" flat>
          <template v-slot:text>
            <v-text-field
              v-model="search"
              label="Search Satellite"
              prepend-inner-icon="mdi-magnify"
              variant="outlined"
              hide-details
              single-line
            />
          </template>

          <v-alert v-if="errorMessage" type="error" dense class="mb-4">
            {{ errorMessage }}
          </v-alert>

          <v-list v-if="satellites.length > 0">
            <v-list-item
              v-for="sat in filteredSatellites"
              :key="sat.name"
              :title="sat.name"
              @click="selectSatellite(sat)"
            >
              <template v-slot:append>
                <v-btn icon @click.stop="selectSatellite(sat)" size="small">
                  <v-icon>mdi-eye</v-icon>
                </v-btn>
              </template>
            </v-list-item>
          </v-list>

          <v-card-text class="mt-4">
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
          <CesiumGlobe v-if="selectedSatellite" :selectedSatellite="selectedSatellite" @position-update="handlePositionUpdate" />
          <div v-else class="empty-state">
            <p>Select a satellite to see the orbit on the globe.</p>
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
  overflow-y: auto;
}

.globe-panel {
  height: 100%;
  position: relative;
}

.globe-card {
  height: 100%;
  min-height: 480px;
  padding: 0;
}

.empty-state {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.75);
  padding: 24px;
  text-align: center;
}
</style>
