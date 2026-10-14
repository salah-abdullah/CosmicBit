<template>
  <SettingRow title="Dark mode" description="Use the dark theme across the app.">
    <v-switch v-model="isDark" color="primary" hide-details density="compact" />
  </SettingRow>

  <SettingRow title="Distance units" description="Used for satellite altitude.">
    <v-btn-toggle v-model="settings.distanceUnit" mandatory divided density="compact" color="primary">
      <v-btn value="km">km</v-btn>
      <v-btn value="miles">miles</v-btn>
    </v-btn-toggle>
  </SettingRow>

  <SettingRow title="Coordinate format" description="Decimal (12.34°) or degrees-minutes-seconds.">
    <v-btn-toggle v-model="settings.coordinateFormat" mandatory divided density="compact" color="primary">
      <v-btn value="Decimal">Decimal</v-btn>
      <v-btn value="DMS">DMS</v-btn>
    </v-btn-toggle>
  </SettingRow>
</template>

<script setup>
import { computed } from 'vue'
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

const { settings } = useSettings()

const isDark = computed({
  get: () => settings.theme === 'dark',
  set: (value) => {
    settings.theme = value ? 'dark' : 'light'
  }
})
</script>
