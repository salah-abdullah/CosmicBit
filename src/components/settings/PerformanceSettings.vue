<template>
  <SettingRow title="Simulation speed" description="How fast time passes on the globe.">
    <v-select
      v-model="settings.timeSpeed"
      :items="TIME_SPEED_OPTIONS"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>

  <SettingRow title="Render quality" description="Lower it if the globe feels slow.">
    <v-btn-toggle v-model="settings.renderQuality" mandatory divided density="compact" color="primary">
      <v-btn v-for="level in QUALITY_OPTIONS" :key="level" :value="level">
        {{ level }}
      </v-btn>
    </v-btn-toggle>
  </SettingRow>

  <SettingRow title="FPS counter" description="Show frames per second on the globe.">
    <v-switch v-model="settings.showFps" color="primary" hide-details density="compact" />
  </SettingRow>
</template>

<script setup>
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

const TIME_SPEED_OPTIONS = [
  { title: 'Real time (1x)', value: 1 },
  { title: '10x', value: 10 },
  { title: '60x (1 min / sec)', value: 60 },
  { title: '300x', value: 300 },
  { title: '600x (10 min / sec)', value: 600 }
]
const QUALITY_OPTIONS = ['Low', 'Medium', 'High']

const { settings } = useSettings()
</script>
