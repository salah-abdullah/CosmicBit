<template>
  <SettingRow title="View mode" description="Show Earth as a globe or a flat map.">
    <v-select
      v-model="settings.sceneMode"
      :items="SCENE_MODE_OPTIONS"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>

  <SettingRow title="Base map" description="Imagery drawn on the Earth's surface.">
    <v-select
      v-model="settings.baseMap"
      :items="BASE_MAP_OPTIONS"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>

  <SettingRow title="Map brightness" description="Dim or brighten the base map.">
    <v-slider
      v-model="settings.imageryBrightness"
      class="setting-control"
      :min="0.3"
      :max="2"
      :step="0.1"
      thumb-label
      hide-details
      color="primary"
    />
  </SettingRow>

  <SettingRow
    v-for="toggle in TOGGLES"
    :key="toggle.key"
    :title="toggle.title"
    :description="toggle.description"
  >
    <v-switch v-model="settings[toggle.key]" color="primary" hide-details density="compact" />
  </SettingRow>
</template>

<script setup>
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

const SCENE_MODE_OPTIONS = [
  { title: '3D globe', value: '3D' },
  { title: '2D map', value: '2D' },
  { title: 'Columbus view (2.5D)', value: 'Columbus' }
]
const BASE_MAP_OPTIONS = ['Satellite', 'Street', 'Dark', 'Light']
const TOGGLES = [
  { key: 'showAtmosphere', title: 'Atmosphere', description: 'Glow around the Earth\'s edge.' },
  { key: 'enableLighting', title: 'Day / night lighting', description: 'Shade the night side. Uses more GPU.' },
  { key: 'showGrid', title: 'Grid lines', description: 'Overlay latitude and longitude lines.' },
  { key: 'showStars', title: 'Stars', description: 'Show the star background.' },
  { key: 'showSunMoon', title: 'Sun and moon', description: 'Show them in space around the globe.' }
]

const { settings } = useSettings()
</script>
