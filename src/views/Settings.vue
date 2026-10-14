<template>
  <v-container class="pa-4">
    <v-row>
      <v-col cols="12">
        <v-card class="pa-4 mb-4">
          <h1>Settings</h1>
          <p class="text-subtitle-1">
            Customize how the globe and satellite views behave. Settings are saved locally in your browser.
          </p>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="pa-4 mb-4">
          <h2>Display</h2>
          <v-row>
            <v-col cols="12">
              <v-switch v-model="isDark" label="Dark Mode" hide-details />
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
                v-model="settings.showGrid"
                label="Show grid lines"
                hide-details
              />
              <v-switch
                v-model="settings.showOrbits"
                label="Show orbit lines"
                hide-details
              />
            </v-col>
          </v-row>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="pa-4 mb-4">
          <h2>Units</h2>
          <v-row>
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
          </v-row>
        </v-card>
      </v-col>

      <v-col cols="12">
        <v-card class="pa-4">
          <h2>Actions</h2>
          <p class="text-body-2 mb-4">
            Your preferences are automatically saved as you change them.
          </p>
          <v-btn color="primary" variant="tonal" @click="resetSettings">
            Restore defaults
          </v-btn>
        </v-card>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
import { computed } from 'vue'
import { useSettings } from '@/composables/useSettings'

const { settings, resetSettings } = useSettings()

const isDark = computed({
  get: () => settings.theme === 'dark',
  set: (value) => {
    settings.theme = value ? 'dark' : 'light'
  }
})

const baseMapOptions = ['Street', 'Dark', 'Light']
const distanceOptions = ['km', 'miles']
const coordinateOptions = ['Decimal', 'DMS']
</script>
