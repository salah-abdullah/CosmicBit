<template>
  <v-card class="picker" rounded="xl" elevation="8">
    <div class="picker-heading">
      <v-icon icon="mdi-satellite-variant" color="primary" />
      <span class="text-subtitle-1 font-weight-semibold">Satellite</span>
      <v-chip
        v-if="current"
        size="x-small"
        color="success"
        variant="flat"
        class="ms-auto"
        prepend-icon="mdi-circle-medium"
      >
        Live
      </v-chip>
    </div>

    <v-autocomplete
      v-model="selectedId"
      :items="satellites"
      item-title="name"
      item-value="id"
      :loading="isLoading"
      :disabled="isLoading || !!errorMessage"
      placeholder="Search satellites"
      prepend-inner-icon="mdi-magnify"
      variant="solo-filled"
      density="comfortable"
      flat
      hide-details
      no-data-text="No satellites found"
    />

    <v-alert v-if="errorMessage" type="error" variant="tonal" density="compact" class="mt-3">
      {{ errorMessage }}
    </v-alert>

    <div v-if="current" class="row mt-3">
      <span class="text-caption text-medium-emphasis">NORAD ID {{ current.id }}</span>
      <v-btn :to="`/satellites/${current.id}`" size="x-small" variant="tonal" append-icon="mdi-arrow-right">
        Overview
      </v-btn>
    </div>

    <!-- Live sky: the whole catalog as points -->
    <v-divider class="my-3" />
    <div class="row">
      <div>
        <div class="text-subtitle-2">All satellites</div>
        <div class="text-caption text-medium-emphasis">
          {{ settings.showCatalog ? `${visibleCount.toLocaleString()} shown · click one to select it` : 'Hidden' }}
        </div>
      </div>
      <v-switch
        v-model="settings.showCatalog"
        color="primary"
        density="compact"
        hide-details
        :disabled="isLoading"
        aria-label="Show all satellites"
      />
    </div>
    <template v-if="settings.showCatalog">
      <v-chip-group v-model="orbitFilter" multiple column class="mt-1">
        <v-chip v-for="cls in ORBIT_CLASSES" :key="cls.key" :value="cls.key" size="small" variant="tonal" filter>
          <span class="dot" :style="{ backgroundColor: cls.color }" />
          {{ cls.key }} {{ (classCounts[cls.key] ?? 0).toLocaleString() }}
        </v-chip>
      </v-chip-group>
      <v-checkbox v-model="watchlistOnly" label="Only my watchlist" density="compact" hide-details color="primary" />
    </template>
  </v-card>
</template>

<script setup>
import { ORBIT_CLASSES } from '@/services/stats'
import { useSettings } from '@/composables/useSettings'

defineProps({
  satellites: { type: Array, required: true },
  // The selected satellite, or undefined while nothing is selected
  current: { type: Object, default: null },
  isLoading: { type: Boolean, default: false },
  errorMessage: { type: String, default: '' },
  // Orbit class -> number of satellites
  classCounts: { type: Object, required: true },
  visibleCount: { type: Number, required: true }
})

const selectedId = defineModel('selectedId', { type: String, default: '' })
// Orbit classes shown in the live sky layer
const orbitFilter = defineModel('orbitFilter', { type: Array, required: true })
const watchlistOnly = defineModel('watchlistOnly', { type: Boolean, default: false })

const { settings } = useSettings()
</script>

<style scoped>
.picker {
  padding: 16px;
}

.picker-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  margin-right: 6px;
}
</style>
