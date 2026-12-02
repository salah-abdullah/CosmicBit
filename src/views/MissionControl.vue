<template>
  <v-container class="mission">
    <v-alert v-if="notice" type="warning" variant="tonal" class="mb-4" closable>
      {{ notice }}
    </v-alert>

    <v-row dense>
      <v-col cols="12" lg="4">
        <WatchlistPanel
          v-model:selected-id="selectedId"
          :satellites="satellites"
          :watched="watched"
          :positions="positions"
          :is-loading="isLoading"
        />
      </v-col>

      <v-col cols="12" lg="8" class="d-flex flex-column ga-3">
        <MissionViewPanel
          class="h-auto"
          :satellite="selected"
          :fleet="fleetDots"
          :is-loading="isLoading"
          @select="selectedId = $event"
        />
        <PowerPanel class="h-auto" :satellite="selected" :is-loading="isLoading" />
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Satellite } from '@/types'
import WatchlistPanel from '@/components/mission/WatchlistPanel.vue'
import MissionViewPanel from '@/components/mission/MissionViewPanel.vue'
import PowerPanel from '@/components/mission/PowerPanel.vue'
import { useSatelliteCatalog } from '@/composables/useSatelliteCatalog'
import { useLiveFleet } from '@/composables/useLiveFleet'
import { useWatchlist } from '@/composables/useWatchlist'

const { t } = useI18n()
const { satellites, isLoading, errorKey, warningKey } = useSatelliteCatalog()
const { ids: watchlist } = useWatchlist()

const notice = computed(() => {
  const key = errorKey.value || warningKey.value
  return key ? t(key) : ''
})
const selectedId = ref<string | null>(watchlist.value[0] ?? null)

const satelliteById = computed(() => new Map(satellites.value.map(sat => [sat.id, sat] as const)))

// Watchlist: saved NORAD ids that exist in the loaded catalog
const watched = computed(() =>
  watchlist.value.map(id => satelliteById.value.get(id)).filter((sat): sat is Satellite => Boolean(sat))
)
const selected = computed(
  () => (selectedId.value ? satelliteById.value.get(selectedId.value) : undefined) ?? watched.value[0] ?? null
)

const { positions } = useLiveFleet(() => watched.value)

// Every other watched satellite, drawn as a clickable dot on the map
const fleetDots = computed(() =>
  watched.value.flatMap(sat => {
    const position = positions.value.get(sat.id)
    return position && sat.id !== selected.value?.id
      ? [{ id: sat.id, label: sat.name, lat: position.lat, lon: position.lon }]
      : []
  })
)
</script>

<style scoped>
.mission {
  max-width: 1280px;
  padding: 20px 24px 40px;
}

@media (max-width: 599px) {
  .mission {
    padding: 16px 16px 32px;
  }
}
</style>
