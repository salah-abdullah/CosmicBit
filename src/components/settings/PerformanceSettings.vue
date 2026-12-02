<template>
  <SettingRow :title="t('settings.timeSpeed')" :description="t('settings.timeSpeedDesc')">
    <v-select
      v-model="settings.timeSpeed"
      :items="timeSpeedOptions"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
    />
  </SettingRow>

  <SettingRow :title="t('settings.quality')" :description="t('settings.qualityDesc')">
    <v-btn-toggle v-model="settings.renderQuality" mandatory divided density="compact" color="primary">
      <v-btn v-for="level in QUALITY_LEVELS" :key="level" :value="level">
        {{ t(`settings.qualities.${level}`) }}
      </v-btn>
    </v-btn-toggle>
  </SettingRow>

  <SettingRow :title="t('settings.fps')" :description="t('settings.fpsDesc')">
    <v-switch v-model="settings.showFps" color="primary" hide-details density="compact" />
  </SettingRow>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

const TIME_SPEEDS = [1, 10, 60, 300, 600]
const QUALITY_LEVELS = ['Low', 'Medium', 'High']

const { t } = useI18n()
const { settings } = useSettings()

const timeSpeedOptions = computed(() =>
  TIME_SPEEDS.map(value => ({ value, title: t(`settings.speeds.${value}`) }))
)
</script>
