<template>
  <SettingRow :title="t('settings.orbitLine')" :description="t('settings.orbitLineDesc')">
    <v-switch v-model="settings.showOrbits" color="primary" hide-details density="compact" />
  </SettingRow>

  <SettingRow :title="t('settings.orbitColor')" :description="t('settings.orbitColorDesc')">
    <div class="color-options">
      <button
        v-for="color in ORBIT_COLOR_OPTIONS"
        :key="color.name"
        type="button"
        class="color-swatch"
        :class="{ selected: settings.orbitColor === color.name }"
        :style="{ backgroundColor: color.hex }"
        :title="t(`settings.colors.${color.name}`)"
        :aria-label="t(`settings.colors.${color.name}`)"
        :aria-pressed="settings.orbitColor === color.name"
        @click="settings.orbitColor = color.name"
      />
    </div>
  </SettingRow>

  <SettingRow :title="t('settings.orbitWidth')" :description="t('settings.orbitWidthDesc')">
    <v-slider
      v-model="settings.orbitWidth"
      class="setting-control"
      :min="1"
      :max="8"
      :step="1"
      thumb-label
      hide-details
      color="primary"
    />
  </SettingRow>

  <SettingRow :title="t('settings.orbitStyle')" :description="t('settings.orbitStyleDesc')">
    <v-btn-toggle v-model="settings.orbitStyle" mandatory divided density="compact" color="primary">
      <v-btn value="passes">{{ t('settings.orbitPasses') }}</v-btn>
      <v-btn value="ring">{{ t('settings.orbitRing') }}</v-btn>
    </v-btn-toggle>
  </SettingRow>

  <SettingRow :title="t('settings.sunlight')" :description="t('settings.sunlightDesc')">
    <v-switch v-model="settings.showSunlight" color="primary" hide-details density="compact" />
  </SettingRow>

  <SettingRow :title="t('settings.pointSize')" :description="t('settings.pointSizeDesc')">
    <v-slider
      v-model="settings.pointSize"
      class="setting-control"
      :min="6"
      :max="30"
      :step="1"
      thumb-label
      hide-details
      color="primary"
    />
  </SettingRow>

  <SettingRow :title="t('settings.label')" :description="t('settings.labelDesc')">
    <v-switch v-model="settings.showLabel" color="primary" hide-details density="compact" />
  </SettingRow>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

// `name` is the saved setting value; the shown name is translated under settings.colors
const ORBIT_COLOR_OPTIONS = [
  { name: 'Yellow', hex: '#ffd600' },
  { name: 'Cyan', hex: '#00e5ff' },
  { name: 'Green', hex: '#00e676' },
  { name: 'Magenta', hex: '#e040fb' },
  { name: 'White', hex: '#ffffff' }
]

const { t } = useI18n()
const { settings } = useSettings()
</script>

<style scoped>
.color-options {
  display: flex;
  gap: 10px;
}

.color-swatch {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 2px solid rgba(var(--v-border-color), var(--v-border-opacity));
  cursor: pointer;
  transition: transform 0.15s;
}

.color-swatch:hover {
  transform: scale(1.1);
}

.color-swatch.selected {
  outline: 2px solid rgb(var(--v-theme-primary));
  outline-offset: 2px;
}
</style>
