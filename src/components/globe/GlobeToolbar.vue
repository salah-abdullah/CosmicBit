<template>
  <div class="toolbar">
    <v-tooltip :text="t('globe.resetView')" location="left">
      <template #activator="{ props: tip }">
        <v-btn v-bind="tip" icon="mdi-earth" variant="text" @click="emit('reset-view')" />
      </template>
    </v-tooltip>
    <v-tooltip :text="t('globe.focus')" location="left">
      <template #activator="{ props: tip }">
        <v-btn
          v-bind="tip"
          icon="mdi-crosshairs-gps"
          variant="text"
          :disabled="!canFocus"
          @click="emit('focus-satellite')"
        />
      </template>
    </v-tooltip>
    <v-tooltip :text="t('globe.toggleOrbit')" location="left">
      <template #activator="{ props: tip }">
        <v-btn
          v-bind="tip"
          icon="mdi-orbit"
          variant="text"
          :color="settings.showOrbits ? 'primary' : undefined"
          @click="settings.showOrbits = !settings.showOrbits"
        />
      </template>
    </v-tooltip>
    <v-tooltip :text="t('globe.toggleSunlight')" location="left">
      <template #activator="{ props: tip }">
        <v-btn
          v-bind="tip"
          icon="mdi-weather-sunny"
          variant="text"
          :color="settings.showSunlight ? 'primary' : undefined"
          @click="settings.showSunlight = !settings.showSunlight"
        />
      </template>
    </v-tooltip>
    <v-tooltip :text="t('globe.toggleLabel')" location="left">
      <template #activator="{ props: tip }">
        <v-btn
          v-bind="tip"
          icon="mdi-label-outline"
          variant="text"
          :color="settings.showLabel ? 'primary' : undefined"
          @click="settings.showLabel = !settings.showLabel"
        />
      </template>
    </v-tooltip>
    <v-tooltip :text="t('nav.settings')" location="left">
      <template #activator="{ props: tip }">
        <v-btn v-bind="tip" icon="mdi-cog-outline" variant="text" to="/settings" />
      </template>
    </v-tooltip>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { useSettings } from '@/composables/useSettings'

defineProps({
  // Whether there is a selected satellite to fly to
  canFocus: { type: Boolean, default: false }
})

const emit = defineEmits(['reset-view', 'focus-satellite'])

const { t } = useI18n()
const { settings } = useSettings()
</script>

<style scoped>
.toolbar {
  display: flex;
  flex-direction: column;
  padding: 4px;
  border-radius: 16px;
}
</style>
