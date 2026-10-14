<template>
  <v-container class="catalog">
    <header class="catalog-header">
      <div>
        <div class="eyebrow"><v-icon icon="mdi-satellite-variant" size="small" /> Catalog</div>
        <h1 class="text-h4 font-weight-bold">Satellites</h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          {{ isLoading ? 'Loading catalog…' : `${filtered.length.toLocaleString()} of ${rows.length.toLocaleString()} satellites` }}
        </p>
      </div>
      <v-btn to="/globe" variant="tonal" prepend-icon="mdi-earth" rounded="lg">Open globe</v-btn>
    </header>

    <v-alert v-if="errorMessage" :type="rows.length ? 'warning' : 'error'" variant="tonal" class="mb-4" closable>
      {{ errorMessage }}
    </v-alert>

    <v-text-field
      v-model="search"
      placeholder="Search by name, NORAD ID or launch (e.g. 1998-067A)"
      prepend-inner-icon="mdi-magnify"
      variant="solo-filled"
      flat
      rounded="lg"
      hide-details
      clearable
      class="mb-3"
    />

    <v-chip-group v-model="orbitFilter" class="filters" selected-class="text-primary" mandatory>
      <v-chip value="ALL" variant="tonal" filter>All {{ rows.length.toLocaleString() }}</v-chip>
      <v-chip v-for="cls in ORBIT_CLASSES" :key="cls.key" :value="cls.key" variant="tonal" filter>
        <span class="dot" :style="{ backgroundColor: cls.color }" />
        {{ cls.key }} {{ (counts[cls.key] ?? 0).toLocaleString() }}
      </v-chip>
    </v-chip-group>

    <v-card variant="flat" border rounded="xl" class="list-card">
      <div v-if="isLoading" class="state">
        <v-progress-circular indeterminate color="primary" />
        <p>Loading satellites…</p>
      </div>
      <div v-else-if="filtered.length === 0" class="state">
        <v-icon icon="mdi-satellite-uplink" size="48" />
        <p>{{ rows.length ? 'No satellites match your filters.' : 'No satellite data available.' }}</p>
      </div>

      <div v-else class="table-scroll">
        <div class="table">
          <!-- Sortable header -->
          <div class="grid head" role="row">
            <div class="cell">Orbit</div>
            <button
              v-for="col in COLUMNS"
              :key="col.key"
              type="button"
              class="cell head-btn"
              :class="{ active: sortKey === col.key, numeric: col.numeric }"
              @click="setSort(col.key)"
            >
              {{ col.label }}
              <v-icon
                v-if="sortKey === col.key"
                :icon="sortDesc ? 'mdi-arrow-down' : 'mdi-arrow-up'"
                size="14"
              />
            </button>
            <div class="cell" />
          </div>

          <div class="rows">
            <template v-for="item in pageRows" :key="item.sat.id">
              <div class="grid row" role="row">
                <div class="cell">
                  <span class="badge" :style="badgeStyle(item.orbit)">{{ item.orbit ?? '?' }}</span>
                </div>
                <div class="cell name-cell">
                  <router-link :to="`/satellites/${item.sat.id}`" class="row-name">{{ item.sat.name }}</router-link>
                  <div class="row-meta">NORAD {{ item.sat.id }}</div>
                </div>
                <div class="cell">
                  <div>{{ item.details.designator || '—' }}</div>
                </div>
                <div class="cell numeric">{{ distance(item.values.perigee) }}</div>
                <div class="cell numeric">{{ distance(item.values.apogee) }}</div>
                <div class="cell numeric">{{ fixed(item.values.period, 1, ' min') }}</div>
                <div class="cell numeric">{{ fixed(item.values.inclination, 2, '°') }}</div>
                <div class="cell numeric">{{ fixed(item.values.eccentricity, 4) }}</div>
                <div class="cell numeric">{{ fixed(item.values.revsPerDay, 2) }}</div>
                <div class="cell numeric" :class="{ stale: isStale(item.values.age) }">
                  {{ ageLabel(item.values.age) }}
                </div>
                <div class="cell action">
                  <v-btn
                    :to="`/satellites/${item.sat.id}`"
                    icon
                    variant="text"
                    size="small"
                    :aria-label="`Overview of ${item.sat.name}`"
                  >
                    <v-icon icon="mdi-information-outline" />
                    <v-tooltip activator="parent" location="top">Overview</v-tooltip>
                  </v-btn>
                  <v-btn
                    :to="{ path: '/globe', query: { sat: item.sat.id } }"
                    icon
                    variant="tonal"
                    color="primary"
                    size="small"
                    :aria-label="`Open ${item.sat.name} on the globe`"
                  >
                    <v-icon icon="mdi-earth" />
                    <v-tooltip activator="parent" location="top">Open on globe</v-tooltip>
                  </v-btn>
                </div>
              </div>
            </template>
          </div>
        </div>
      </div>

      <!-- Pagination -->
      <div v-if="!isLoading && filtered.length > 0" class="pager">
        <div class="pager-info">
          {{ rangeStart.toLocaleString() }}–{{ rangeEnd.toLocaleString() }} of {{ filtered.length.toLocaleString() }}
        </div>
        <v-pagination
          v-model="page"
          :length="pageCount"
          :total-visible="mdAndUp ? 7 : 3"
          density="comfortable"
          rounded="lg"
          active-color="primary"
        />
        <div class="pager-size">
          <span class="pager-label">Rows per page</span>
          <v-select
            v-model="pageSize"
            :items="PAGE_SIZES"
            density="compact"
            variant="outlined"
            hide-details
            class="size-select"
          />
        </div>
      </div>
    </v-card>
  </v-container>
</template>

<script setup>
import { ref, shallowRef, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useDisplay } from 'vuetify'
import { useSettings } from '@/composables/useSettings'
import { loadSatellites } from '@/services/tle'
import { ORBIT_CLASSES, orbitElements, classifyOrbit, tleDetails } from '@/services/stats'
import { formatDistance } from '@/utils/format'

const PAGE_SIZES = [25, 50, 100]
const DEFAULT_PAGE_SIZE = 50
const METERS_PER_KM = 1000
const MINUTES_PER_DAY = 1440
const STALE_TLE_DAYS = 30

// The "Satellite" column sorts by name; every other column sorts by `row.values[key]`.
const COLUMNS = [
  { key: 'name', label: 'Satellite' },
  { key: 'launch', label: 'Launched' },
  { key: 'perigee', label: 'Perigee', numeric: true },
  { key: 'apogee', label: 'Apogee', numeric: true },
  { key: 'period', label: 'Period', numeric: true },
  { key: 'inclination', label: 'Incl.', numeric: true },
  { key: 'eccentricity', label: 'Ecc.', numeric: true },
  { key: 'revsPerDay', label: 'Rev/day', numeric: true },
  { key: 'age', label: 'TLE age', numeric: true }
]

const route = useRoute()
const { mdAndUp } = useDisplay()
const { settings } = useSettings()

const search = ref(String(route.query.q ?? ''))
const sortKey = ref('name')
const sortDesc = ref(false)
const orbitFilter = ref('ALL')
const isLoading = ref(true)
const errorMessage = ref('')
// shallowRef: the catalog has thousands of entries that never mutate
const rows = shallowRef([])


const counts = computed(() => {
  const result = {}
  for (const row of rows.value) {
    if (row.orbit) result[row.orbit] = (result[row.orbit] ?? 0) + 1
  }
  return result
})

function buildRow(sat, now) {
  const elements = orbitElements(sat.tleLine2)
  const details = tleDetails(sat.tleLine1, now)
  return {
    sat,
    orbit: elements ? classifyOrbit(elements) : null,
    details,
    values: {
      launch: details.launchYear,
      perigee: elements?.perigeeKm ?? null,
      apogee: elements?.apogeeKm ?? null,
      period: elements?.periodMin ?? null,
      inclination: elements?.inclination ?? null,
      eccentricity: elements?.eccentricity ?? null,
      revsPerDay: elements ? MINUTES_PER_DAY / elements.periodMin : null,
      age: details.ageDays
    }
  }
}

function setSort(key) {
  if (sortKey.value === key) {
    sortDesc.value = !sortDesc.value
    return
  }
  sortKey.value = key
  sortDesc.value = false
}

function compareRows(a, b) {
  if (sortKey.value === 'name') return a.sat.name.localeCompare(b.sat.name)
  const [x, y] = [a.values[sortKey.value], b.values[sortKey.value]]
  // Missing values always sink to the bottom, whichever way we sort
  if (x === null && y === null) return 0
  if (x === null) return 1
  if (y === null) return -1
  return x - y
}

const filtered = computed(() => {
  const query = (search.value ?? '').trim().toLowerCase()
  const list = rows.value.filter(row => {
    if (orbitFilter.value !== 'ALL' && row.orbit !== orbitFilter.value) return false
    if (!query) return true
    return (
      row.sat.name.toLowerCase().includes(query) ||
      row.sat.id.includes(query) ||
      row.details.designator.toLowerCase().includes(query)
    )
  })
  const sorted = list.sort(compareRows)
  if (!sortDesc.value) return sorted
  // Reverse only the rows that have a value so empty ones stay at the bottom
  const withValue = sorted.filter(row => sortKey.value === 'name' || row.values[sortKey.value] !== null)
  const hasValue = new Set(withValue)
  const without = sorted.filter(row => !hasValue.has(row))
  return [...withValue.reverse(), ...without]
})

// Pagination: only the current page's rows are rendered.
const page = ref(1)
const pageSize = ref(DEFAULT_PAGE_SIZE)
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)))
const pageRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})
const rangeStart = computed(() => (filtered.value.length ? (page.value - 1) * pageSize.value + 1 : 0))
const rangeEnd = computed(() => Math.min(page.value * pageSize.value, filtered.value.length))

// A new search, filter, sort or page size starts again at page 1
watch([search, orbitFilter, sortKey, sortDesc, pageSize], () => {
  page.value = 1
})

function distance(km) {
  return km === null ? '—' : formatDistance(km * METERS_PER_KM, settings.distanceUnit)
}

function fixed(value, digits, suffix = '') {
  return value === null ? '—' : `${value.toFixed(digits)}${suffix}`
}

function ageLabel(days) {
  if (days === null) return '—'
  if (days < 1) return `${Math.round(days * 24)} h`
  return `${Math.round(days)} d`
}

function isStale(days) {
  return days !== null && days > STALE_TLE_DAYS
}

function badgeStyle(orbit) {
  const color = ORBIT_CLASSES.find(cls => cls.key === orbit)?.color ?? '#9e9e9e'
  return { color, backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)` }
}

onMounted(async () => {
  try {
    const result = await loadSatellites()
    const now = Date.now()
    rows.value = result.satellites.map(sat => buildRow(sat, now))
    if (result.usedFallback) {
      errorMessage.value = 'Your selected data source is unavailable, so a smaller set of satellites from a backup source is shown. You can change the source in Settings → Data.'
    }
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Unable to load satellite data at this time. Check your connection or pick another data source in Settings → Data.'
  } finally {
    isLoading.value = false
  }
})
</script>

<style scoped>
.catalog {
  max-width: 1280px;
  padding: 32px 24px;
}

.catalog-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(var(--v-theme-primary));
  margin-bottom: 4px;
}

.filters {
  margin-bottom: 12px;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  margin-right: 6px;
}

.list-card {
  overflow: hidden;
}

.state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 320px;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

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

.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 16px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.pager-info,
.pager-label {
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pager-size {
  display: flex;
  align-items: center;
  gap: 8px;
}

.size-select {
  width: 90px;
}

.stale {
  color: rgb(var(--v-theme-warning));
}

.badge {
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 36px;
  border-radius: 10px;
  font-size: 0.75rem;
  font-weight: 700;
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

@media (max-width: 959px) {
  .catalog {
    padding: 20px 16px;
  }
}
</style>
