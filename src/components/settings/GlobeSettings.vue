<template>
  <SettingRow :title="t('settings.viewMode')" :description="t('settings.viewModeDesc')">
    <v-select
      v-model="settings.sceneMode"
      :items="sceneModeOptions"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>

  <SettingRow :title="t('settings.baseMap')" :description="t('settings.baseMapDesc')">
    <v-select
      v-model="settings.baseMap"
      :items="baseMapOptions"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>

  <SettingRow :title="t('settings.brightness')" :description="t('settings.brightnessDesc')">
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
    :title="t(`settings.${toggle.messageKey}`)"
    :description="t(`settings.${toggle.messageKey}Desc`)"
  >
    <v-switch v-model="settings[toggle.key]" color="primary" hide-details density="compact" />
  </SettingRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

const SCENE_MODES = ['3D', '2D', 'Columbus']
const BASE_MAPS = ['Satellite', 'Street', 'Dark', 'Light']
// Setting key -> message key under `settings`
const TOGGLES = [
  { key: 'showAtmosphere', messageKey: 'atmosphere' },
  { key: 'enableLighting', messageKey: 'lighting' },
  { key: 'showGrid', messageKey: 'grid' },
  { key: 'showStars', messageKey: 'stars' },
  { key: 'showSunMoon', messageKey: 'sunMoon' }
]

const { t } = useI18n()
const { settings } = useSettings()

const sceneModeOptions = computed(() => SCENE_MODES.map(value => ({ value, title: t(`settings.sceneModes.${value}`) })))
const baseMapOptions = computed(() => BASE_MAPS.map(value => ({ value, title: t(`settings.baseMaps.${value}`) })))
</script>
