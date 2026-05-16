<template>
  <v-container class="pa-4">
    <v-row>
      <v-col cols="12">
        <v-card class="pa-4 mb-4">
          <div>
            <h1>Settings</h1>
            <p class="text-subtitle-1">
              Customize how the globe and satellite views behave. Settings are saved locally in your browser.
            </p>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="pa-4 mb-4">
          <h2>Display</h2>
          <v-row>
            <v-col cols="12">
              <v-switch
                v-model="isDark"
                label="Dark Mode"
                hide-details
              />
            </v-col>

            <v-col cols="12">
              <v-select
                label="Globe base map"
                :items="baseMapOptions"
                v-model="settings.baseMap"
                density="compact"
              />
            </v-col>

            <v-col cols="12">
              <v-switch
                v-model="settings.showAtmosphere"
                label="Show atmosphere"
                hide-details
              />
              <v-switch
                v-model="settings.showClouds"
                label="Show clouds"
                hide-details
              />
              <v-switch
                v-model="settings.showGrid"
                label="Show grid lines"
                hide-details
              />
            </v-col>
          </v-row>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="pa-4 mb-4">
          <h2>Data & UI</h2>
          <v-row>
            <v-col cols="12">
              <v-select
                label="Refresh interval"
                :items="refreshOptions"
                v-model="settings.refreshInterval"
                density="compact"
              />
            </v-col>

            <v-col cols="12">
              <v-select
                label="Distance units"
                :items="distanceOptions"
                v-model="settings.distanceUnit"
                density="compact"
              />
            </v-col>

            <v-col cols="12">
              <v-select
                label="Coordinate format"
                :items="coordinateOptions"
                v-model="settings.coordinateFormat"
                density="compact"
              />
            </v-col>

            <v-col cols="12">
              <v-switch
                v-model="settings.showTrails"
                label="Show satellite trails"
                hide-details
              />
              <v-switch
                v-model="settings.showOrbits"
                label="Show orbit lines"
                hide-details
              />
              <v-switch
                v-model="settings.favoritesOnly"
                label="Show only favorites"
                hide-details
              />
            </v-col>
          </v-row>
        </v-card>
      </v-col>

      <v-col cols="12">
        <v-card class="pa-4">
          <h2>Actions</h2>
          <p class="text-body-2 mb-4">
            Your preferences are automatically saved as you change them.
          </p>
          <v-row class="align-center">
            <v-col cols="12" md="4">
              <v-btn color="primary" variant="tonal" class="me-3" @click="restoreDefaults">
                Restore defaults
              </v-btn>
              <v-btn color="secondary" variant="outlined" @click="clearSettings">
                Clear saved settings
              </v-btn>
            </v-col>
            <v-col cols="12" md="8" class="d-flex align-center justify-end">
              <div class="text-caption">
                Last saved: <strong>{{ lastSavedAt || 'Never' }}</strong>
              </div>
            </v-col>
          </v-row>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useTheme } from 'vuetify'

const theme = useTheme()
const isDark = computed({
  get: () => theme.global.name.value === 'dark',
  set: (value) => {
    theme.global.name.value = value ? 'dark' : 'light'
  }
})

const defaultSettings = {
  baseMap: 'Satellite',
  showAtmosphere: true,
  showClouds: true,
  showGrid: false,
  refreshInterval: '1 min',
  distanceUnit: 'km',
  coordinateFormat: 'Decimal',
  showTrails: true,
  showOrbits: true,
  favoritesOnly: false
}

const settings = ref({ ...defaultSettings })
const lastSavedAt = ref('')

const baseMapOptions = ['Satellite', 'Street', 'Terrain', 'Dark', 'Light']
const refreshOptions = ['30 sec', '1 min', '5 min', '10 min', 'Manual']
const distanceOptions = ['km', 'miles']
const coordinateOptions = ['Decimal', 'DMS']

function saveSettings() {
  localStorage.setItem('cosmicbit-settings', JSON.stringify(settings.value))
  lastSavedAt.value = new Date().toLocaleString()
}

function restoreDefaults() {
  settings.value = { ...defaultSettings }
  saveSettings()
}

function clearSettings() {
  localStorage.removeItem('cosmicbit-settings')
  settings.value = { ...defaultSettings }
  lastSavedAt.value = ''
}

function loadSettings() {
  try {
    const raw = localStorage.getItem('cosmicbit-settings')
    if (raw) {
      settings.value = { ...defaultSettings, ...JSON.parse(raw) }
      lastSavedAt.value = new Date().toLocaleString()
    }
  } catch (error) {
    console.warn('Could not load settings', error)
  }
}

watch(settings, saveSettings, { deep: true })
onMounted(loadSettings)
</script>
