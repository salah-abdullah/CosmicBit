<template>
  <SettingRow :title="t('settings.dataSource')" :description="t('settings.dataSourceDesc')">
    <v-select
      v-model="settings.dataSource"
      :items="dataSourceOptions"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

const { t } = useI18n()
const { settings } = useSettings()

const dataSourceOptions = computed(() => [
  { title: t('sources.celestrakOption'), value: 'celestrak' },
  { title: t('sources.satnogsOption'), value: 'satnogs' }
])
</script>
