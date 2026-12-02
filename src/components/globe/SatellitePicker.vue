<template>
  <v-card class="picker" rounded="xl" elevation="8">
    <div class="picker-heading">
      <v-icon icon="mdi-satellite-variant" color="primary" />
      <span class="text-subtitle-1 font-weight-semibold">{{ t('globe.satellite') }}</span>
      <v-chip
        v-if="current"
        size="x-small"
        color="success"
        variant="flat"
        class="ms-auto"
        prepend-icon="mdi-circle-medium"
      >
        {{ t('globe.live') }}
      </v-chip>
    </div>

    <v-autocomplete
      v-model="selectedId"
      v-model:search="searchText"
      :items="searchItems"
      no-filter
      item-title="name"
      item-value="id"
      :loading="isLoading"
      :disabled="isLoading || !!errorMessage"
      :placeholder="t('globe.search')"
      prepend-inner-icon="mdi-magnify"
      variant="solo-filled"
      density="comfortable"
      flat
      hide-details
      :no-data-text="t('globe.noResults')"
    />

    <v-alert v-if="errorMessage" type="error" variant="tonal" density="compact" class="mt-3">
      {{ errorMessage }}
    </v-alert>

    <div v-if="current" class="row mt-3">
      <span class="text-caption text-medium-emphasis">{{ t('globe.noradId', { id: current.id }) }}</span>
      <v-btn :to="`/satellites/${current.id}`" size="x-small" variant="tonal" append-icon="mdi-arrow-right">
        {{ t('common.overview') }}
      </v-btn>
    </div>

    <!-- Live sky: the whole catalog as points -->
    <v-divider class="my-3" />
    <div class="row">
      <div>
        <div class="text-subtitle-2">{{ t('globe.allSatellites') }}</div>
        <div class="text-caption text-medium-emphasis">
          {{
            settings.showCatalog ? t('globe.shown', { count: formatCount(visibleCount) }) : t('globe.hidden')
          }}
        </div>
      </div>
      <v-switch
        v-model="settings.showCatalog"
        color="primary"
        density="compact"
        hide-details
        :disabled="isLoading"
        :aria-label="t('globe.showAll')"
      />
    </div>
    <template v-if="settings.showCatalog">
      <v-chip-group v-model="orbitFilter" multiple column class="mt-1">
        <v-chip
          v-for="cls in ORBIT_CLASSES"
          :key="cls.key"
          :value="cls.key"
          size="small"
          variant="tonal"
          filter
        >
          <span class="dot" :style="{ backgroundColor: cls.color }" />
          {{ cls.key }} {{ formatCount(classCounts[cls.key] ?? 0) }}
        </v-chip>
      </v-chip-group>
      <v-checkbox
        v-model="watchlistOnly"
        :label="t('globe.watchlistOnly')"
        density="compact"
        hide-details
        color="primary"
      />
    </template>
  </v-card>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { Satellite } from '@/types'
import { ORBIT_CLASSES } from '@/services/stats'
import { useSettings } from '@/composables/useSettings'
import { useSatelliteSearch } from '@/composables/useSatelliteSearch'
import { formatCount } from '@/utils/format'

// `current` is the selected satellite, or undefined while nothing is selected;
// `classCounts` maps orbit class -> number of satellites
const props = withDefaults(
  defineProps<{
    satellites: Satellite[]
    current?: Satellite | null
    isLoading?: boolean
    errorMessage?: string
    classCounts: Record<string, number>
    visibleCount: number
  }>(),
  { current: null, isLoading: false, errorMessage: '' }
)

const selectedId = defineModel<string>('selectedId', { default: '' })
// Orbit classes shown in the live sky layer
const orbitFilter = defineModel<string[]>('orbitFilter', { required: true })
const watchlistOnly = defineModel<boolean>('watchlistOnly', { default: false })

const { t } = useI18n()
const { settings } = useSettings()
const { searchText, items: searchItems } = useSatelliteSearch(() => props.satellites, selectedId)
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
