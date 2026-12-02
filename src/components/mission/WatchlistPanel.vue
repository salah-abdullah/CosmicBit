<template>
  <PanelCard
    :title="t('mission.watchlist')"
    :subtitle="t('mission.watchCount', { count: watched.length, max: MAX_WATCHED })"
  >
    <v-autocomplete
      v-model="addValue"
      :items="satellites"
      item-title="name"
      item-value="id"
      :disabled="isLoading || isFull"
      :placeholder="isFull ? t('mission.full') : t('mission.add')"
      prepend-inner-icon="mdi-plus"
      variant="solo-filled"
      density="compact"
      flat
      rounded="lg"
      hide-details
      hide-no-data
      class="mb-3"
      @update:model-value="addSatellite"
    />

    <v-skeleton-loader v-if="isLoading" type="list-item-two-line@4" />
    <template v-else>
      <p v-if="!watched.length" class="empty">{{ t('mission.empty') }}</p>
      <ul v-else class="watch-list">
        <li v-for="item in rows" :key="item.sat.id">
          <div
            class="watch-row"
            :class="{ active: item.sat.id === selectedId }"
            role="button"
            tabindex="0"
            @click="selectedId = item.sat.id"
            @keydown.enter="selectedId = item.sat.id"
          >
            <OrbitBadge :orbit="item.orbit" size="small" />
            <span class="watch-main">
              <span class="watch-name">{{ item.sat.name }}</span>
              <span class="watch-sub">{{ item.summary }}</span>
            </span>
            <v-btn
              icon="mdi-close"
              size="x-small"
              variant="text"
              :aria-label="t('mission.remove', { name: item.sat.name })"
              @click.stop="removeSatellite(item.sat.id)"
            />
          </div>
        </li>
      </ul>

      <div v-if="presets.length" class="presets">
        <span class="presets-label">{{ t('mission.quickAdd') }}</span>
        <v-chip
          v-for="preset in presets"
          :key="preset.id"
          size="small"
          variant="tonal"
          prepend-icon="mdi-plus"
          :disabled="isFull"
          @click="addSatellite(preset.id)"
        >
          {{ preset.label }}
        </v-chip>
      </div>
    </template>
  </PanelCard>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Satellite } from '@/types'
import type { LiveSample } from '@/composables/useLiveSatellite'
import PanelCard from '@/components/common/PanelCard.vue'
import OrbitBadge from '@/components/common/OrbitBadge.vue'
import { orbitClassOf } from '@/services/stats'
import { useSettings } from '@/composables/useSettings'
import { useWatchlist } from '@/composables/useWatchlist'
import { formatDistanceKm, formatFixed } from '@/utils/format'

// Famous spacecraft offered as one-click additions
const PRESETS = [
  { id: '25544', label: 'ISS' },
  { id: '20580', label: 'Hubble' },
  { id: '48274', label: 'Tiangong' },
  { id: '33591', label: 'NOAA 19' }
]

// `satellites`: whole catalog, for the add box and presets; `watched`: watched satellites that
// exist in the catalog; `positions`: NORAD id -> live position
const props = withDefaults(
  defineProps<{
    satellites: Satellite[]
    watched: Satellite[]
    positions: Map<string, LiveSample>
    isLoading?: boolean
  }>(),
  { isLoading: false }
)

const selectedId = defineModel<string | null>('selectedId', { default: null })

const { t } = useI18n()
const { settings } = useSettings()
const { ids, isFull, isWatched, add, remove, MAX_WATCHED } = useWatchlist()

const addValue = ref<string | null>(null)

const rows = computed(() =>
  props.watched.map(sat => {
    const position = props.positions.get(sat.id)
    return {
      sat,
      orbit: orbitClassOf(sat.tleLine2),
      summary: position
        ? `${formatFixed(position.lat, 1, '°')}, ${formatFixed(position.lon, 1, '°')} · ${formatDistanceKm(position.altKm, settings.distanceUnit)}`
        : t('mission.positionUnavailable')
    }
  })
)

const catalogIds = computed(() => new Set(props.satellites.map(sat => sat.id)))
const presets = computed(() => PRESETS.filter(({ id }) => catalogIds.value.has(id) && !isWatched(id)))

function addSatellite(id: string) {
  addValue.value = null
  if (add(id)) selectedId.value = id
}

function removeSatellite(id: string) {
  remove(id)
  if (selectedId.value === id) selectedId.value = ids.value[0] ?? null
}
</script>

<style scoped>
.empty {
  padding: 16px 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.watch-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 4px;
  max-height: 360px;
  overflow-y: auto;
}

.watch-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 6px 6px 8px;
  border-radius: 12px;
  border: 1px solid transparent;
  cursor: pointer;
  transition:
    background 0.15s,
    border-color 0.15s;
}

.watch-row:hover,
.watch-row:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.watch-row.active {
  background: rgba(var(--v-theme-primary), 0.1);
  border-color: rgba(var(--v-theme-primary), 0.4);
}

.watch-main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  line-height: 1.25;
}

.watch-name {
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.watch-sub {
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.presets {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 12px;
}

.presets-label {
  font-size: 0.72rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
