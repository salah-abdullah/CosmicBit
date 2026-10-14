<template>
  <SettingRow title="Data source">
    <template #description>
      Where satellite orbits (TLEs) are loaded from. If the chosen source is down,
      the app falls back to the others. Reload the page after changing it.
    </template>
    <v-select
      v-model="settings.dataSource"
      :items="DATA_SOURCE_OPTIONS"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>
</template>

<script setup>
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

const DATA_SOURCE_OPTIONS = [
  { title: 'CelesTrak (full catalog)', value: 'celestrak' },
  { title: 'SatNOGS (open data)', value: 'satnogs' }
]

const { settings } = useSettings()
</script>
