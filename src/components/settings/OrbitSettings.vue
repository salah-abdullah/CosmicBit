<template>
  <SettingRow title="Orbit line" description="Draw the predicted path of the satellite.">
    <v-switch v-model="settings.showOrbits" color="primary" hide-details density="compact" />
  </SettingRow>

  <SettingRow title="Orbit color" description="Color of the orbit line.">
    <div class="color-options">
      <button
        v-for="color in ORBIT_COLOR_OPTIONS"
        :key="color.name"
        type="button"
        class="color-swatch"
        :class="{ selected: settings.orbitColor === color.name }"
        :style="{ backgroundColor: color.hex }"
        :title="color.name"
        :aria-label="color.name"
        :aria-pressed="settings.orbitColor === color.name"
        @click="settings.orbitColor = color.name"
      />
    </div>
  </SettingRow>

  <SettingRow title="Orbit line width" description="Thickness in pixels.">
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

  <SettingRow title="Orbit style">
    <template #description>
      Past, current &amp; next shows the previous orbit (grey), the current one
      (orbit color) and the next one (green). Closed orbit shows a single loop as seen from space.
    </template>
    <v-btn-toggle v-model="settings.orbitStyle" mandatory divided density="compact" color="primary">
      <v-btn value="passes">Past, current &amp; next</v-btn>
      <v-btn value="ring">Closed orbit</v-btn>
    </v-btn-toggle>
  </SettingRow>

  <SettingRow title="Satellite size" description="Size of the satellite dot.">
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

  <SettingRow title="Satellite name" description="Show the name next to the satellite.">
    <v-switch v-model="settings.showLabel" color="primary" hide-details density="compact" />
  </SettingRow>
</template>

<script setup>
import SettingRow from '@/components/settings/SettingRow.vue'
import { useSettings } from '@/composables/useSettings'

const ORBIT_COLOR_OPTIONS = [
  { name: 'Yellow', hex: '#ffd600' },
  { name: 'Cyan', hex: '#00e5ff' },
  { name: 'Green', hex: '#00e676' },
  { name: 'Magenta', hex: '#e040fb' },
  { name: 'White', hex: '#ffffff' }
]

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
