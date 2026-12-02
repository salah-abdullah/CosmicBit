<template>
  <div class="table-scroll">
    <div class="table">
      <!-- Sortable header -->
      <div class="grid head" role="row">
        <div class="cell">{{ t('catalog.columns.orbit') }}</div>
        <button
          v-for="col in COLUMNS"
          :key="col.key"
          type="button"
          class="cell head-btn"
          :class="{ active: sortKey === col.key, numeric: col.numeric }"
          @click="setSort(col.key)"
        >
          {{ t(`catalog.columns.${col.key}`) }}
          <v-icon v-if="sortKey === col.key" :icon="sortDesc ? 'mdi-arrow-down' : 'mdi-arrow-up'" size="14" />
        </button>
        <div class="cell" />
      </div>

      <div v-for="item in rows" :key="item.sat.id" class="grid row" role="row">
        <div class="cell">
          <OrbitBadge :orbit="item.orbit" />
        </div>
        <div class="cell">
          <router-link :to="`/satellites/${item.sat.id}`" class="row-name">{{ item.sat.name }}</router-link>
          <div class="row-meta">{{ t('common.norad', { id: item.sat.id }) }}</div>
        </div>
        <div class="cell">{{ item.details.designator || DASH }}</div>
        <div class="cell numeric">{{ distance(item.values.perigee) }}</div>
        <div class="cell numeric">{{ distance(item.values.apogee) }}</div>
        <div class="cell numeric">{{ formatFixed(item.values.period, 1, ' min') }}</div>
        <div class="cell numeric">{{ formatFixed(item.values.inclination, 2, '°') }}</div>
        <div class="cell numeric">{{ formatFixed(item.values.eccentricity, 4) }}</div>
        <div class="cell numeric">{{ formatFixed(item.values.revsPerDay, 2) }}</div>
        <div class="cell numeric" :class="{ stale: isStale(item.values.age) }">
          {{ formatAge(item.values.age) }}
        </div>
        <div class="cell action">
          <v-btn
            :to="`/satellites/${item.sat.id}`"
            icon
            variant="text"
            size="small"
            :aria-label="t('catalog.overviewOf', { name: item.sat.name })"
          >
            <v-icon icon="mdi-information-outline" />
            <v-tooltip activator="parent" location="top">{{ t('common.overview') }}</v-tooltip>
          </v-btn>
          <v-btn
            :to="{ path: '/globe', query: { sat: item.sat.id } }"
            icon
            variant="tonal"
            color="primary"
            size="small"
            :aria-label="t('catalog.openOnGlobeOf', { name: item.sat.name })"
          >
            <v-icon icon="mdi-earth" />
            <v-tooltip activator="parent" location="top">{{ t('catalog.openOnGlobe') }}</v-tooltip>
          </v-btn>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import type { CatalogRow, CatalogValues } from '@/services/catalog'
import OrbitBadge from '@/components/common/OrbitBadge.vue'
import { useSettings } from '@/composables/useSettings'
import { DASH, formatAge, formatDistanceKm, formatFixed } from '@/utils/format'

const STALE_TLE_DAYS = 30

// The "Satellite" column sorts by name; every other column sorts by `row.values[key]`.
// Headings are translated under `catalog.columns.<key>`.
const COLUMNS: { key: 'name' | keyof CatalogValues; numeric?: boolean }[] = [
  { key: 'name' },
  { key: 'launch' },
  { key: 'perigee', numeric: true },
  { key: 'apogee', numeric: true },
  { key: 'period', numeric: true },
  { key: 'inclination', numeric: true },
  { key: 'eccentricity', numeric: true },
  { key: 'revsPerDay', numeric: true },
  { key: 'age', numeric: true }
]

// `rows` come from buildCatalogRow(), already filtered, sorted and paged
defineProps<{ rows: CatalogRow[] }>()

const sortKey = defineModel<'name' | keyof CatalogValues>('sortKey', { default: 'name' })
const sortDesc = defineModel<boolean>('sortDesc', { default: false })

const { t } = useI18n()
const { settings } = useSettings()

// Clicking the sorted column flips the direction; another column sorts ascending
function setSort(key: 'name' | keyof CatalogValues) {
  if (sortKey.value === key) {
    sortDesc.value = !sortDesc.value
    return
  }
  sortKey.value = key
  sortDesc.value = false
}

function distance(km: number | null) {
  return formatDistanceKm(km, settings.distanceUnit)
}

function isStale(days: number | null) {
  return days !== null && days > STALE_TLE_DAYS
}
</script>

<style scoped>
/* Wide table scrolls sideways on small screens */
.table-scroll {
  overflow-x: auto;
}

.table {
  min-width: 1180px;
}

.grid {
  display: grid;
  grid-template-columns: 64px minmax(190px, 1.7fr) minmax(110px, 1fr) repeat(7, minmax(84px, 1fr)) 108px;
  align-items: center;
  column-gap: 8px;
  padding: 0 20px;
}

.head {
  height: 44px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.head-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  text-align: left;
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  cursor: pointer;
}

.head-btn.numeric {
  justify-content: flex-end;
}

.head-btn:hover,
.head-btn.active {
  color: rgb(var(--v-theme-primary));
}

.row {
  height: 68px;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
  font-size: 0.9rem;
  transition: background-color 0.15s;
}

.row:hover {
  background: rgba(var(--v-theme-primary), 0.05);
}

.cell {
  min-width: 0;
}

.cell.numeric {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.cell.action {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}

.stale {
  color: rgb(var(--v-theme-warning));
}

.row-name {
  display: block;
  color: inherit;
  text-decoration: none;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.row-name:hover {
  color: rgb(var(--v-theme-primary));
  text-decoration: underline;
}

.row-meta {
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
