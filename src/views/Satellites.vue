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
            <v-virtual-scroll
              v-if="filteredSatellites.length > 0"
              :items="filteredSatellites"
              item-height="48"
              height="100%"
            >
              <template v-slot:default="{ item }">
                <v-list-item
                  :title="item.name"
                  :active="selectedSatellite?.id === item.id"
                  @click="selectSatellite(item)"
                >
                  <template v-slot:append>
                    <v-btn icon variant="text" size="small" @click.stop="selectSatellite(item)">
                      <v-icon>mdi-eye</v-icon>
                    </v-btn>
                  </template>
                </v-list-item>
              </template>
            </v-virtual-scroll>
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
              :key="selectedSatellite ? selectedSatellite.id : 'none'"
              :selectedSatellite="selectedSatellite"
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
import { ref, shallowRef, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import CesiumGlobe from '@/components/CesiumGlobe.vue'
import { loadSatellites } from '@/services/tle'

const route = useRoute()
const search = ref(String(route.query.q ?? ''))
// shallowRef: the feed has thousands of entries that never mutate
const satellites = shallowRef([])
const selectedSatellite = ref(null)
const errorMessage = ref('')

const filteredSatellites = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return satellites.value
  return satellites.value.filter(sat => sat.name.toLowerCase().includes(query))
})

onMounted(async () => {
  try {
    const result = await loadSatellites()
    satellites.value = result.satellites
    if (result.usedFallback) {
      errorMessage.value = 'The full satellite catalog is temporarily unavailable. Showing a smaller set of popular satellites instead.'
    }
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Unable to load satellite TLE data at this time. Please try again later.'
  }
})

function selectSatellite(item) {
  selectedSatellite.value = item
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
  min-height: 0;
  overflow: hidden;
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
