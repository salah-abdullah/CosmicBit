<template>
  <SettingRow :title="t('settings.language')" :description="t('settings.languageDesc')">
    <v-select
      v-model="settings.locale"
      :items="LANGUAGE_OPTIONS"
      class="setting-control"
      density="compact"
      variant="outlined"
      hide-details
      prepend-inner-icon="mdi-translate"
    />
  </SettingRow>

  <SettingRow :title="t('settings.darkMode')" :description="t('settings.darkModeDesc')">
    <v-switch v-model="isDark" color="primary" hide-details density="compact" />
  </SettingRow>

  <SettingRow :title="t('settings.distanceUnits')" :description="t('settings.distanceUnitsDesc')">
    <v-btn-toggle v-model="settings.distanceUnit" mandatory divided density="compact" color="primary">
      <v-btn value="km">km</v-btn>
      <v-btn value="miles">miles</v-btn>
    </v-btn-toggle>
  </SettingRow>

  <SettingRow :title="t('settings.coordinateFormat')" :description="t('settings.coordinateFormatDesc')">
    <v-btn-toggle v-model="settings.coordinateFormat" mandatory divided density="compact" color="primary">
      <v-btn value="Decimal">{{ t('settings.decimal') }}</v-btn>
      <v-btn value="DMS">DMS</v-btn>
    </v-btn-toggle>
  </SettingRow>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'
import { LOCALE_NAMES, SUPPORTED_LOCALES } from '@/i18n/locales'

// Each language is listed in its own words
const LANGUAGE_OPTIONS = SUPPORTED_LOCALES.map(code => ({ value: code, title: LOCALE_NAMES[code] }))

const { t } = useI18n()
const { settings } = useSettings()

const isDark = computed({
  get: () => settings.theme === 'dark',
  set: value => {
    settings.theme = value ? 'dark' : 'light'
  }
})
</script>
