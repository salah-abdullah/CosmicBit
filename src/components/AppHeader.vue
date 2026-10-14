<template>
  <v-app-bar flat height="64" class="app-header">
    <div class="header-inner">
      <!-- Current page -->
      <div class="page">
        <span class="page-icon"><v-icon :icon="route.meta.icon ?? 'mdi-orbit'" size="20" /></span>
        <div>
          <div class="page-title">{{ route.meta.title ?? 'CosmicBit' }}</div>
          <div class="page-sub">Live satellite tracking</div>
        </div>
      </div>

      <!-- Quick search: jump straight to a satellite on the globe -->
      <v-autocomplete
        ref="searchField"
        v-model="searchValue"
        :items="satellites"
        item-title="name"
        item-value="id"
        :disabled="satellites.length === 0"
        placeholder="Search satellites  ( / )"
        prepend-inner-icon="mdi-magnify"
        variant="solo-filled"
        density="compact"
        flat
        rounded="lg"
        hide-details
        hide-no-data
        class="search"
        @update:model-value="openSatellite"
      />

      <v-spacer />

      <!-- Data source menu + catalog status -->
      <div class="status">
        <v-chip v-if="isLoading" size="small" variant="tonal">Loading catalog…</v-chip>
        <template v-else>
          <v-menu location="bottom end" :close-on-content-click="false">
            <template #activator="{ props }">
              <v-chip
                v-bind="props"
                size="small"
                variant="tonal"
                :color="catalog ? undefined : 'error'"
                :prepend-icon="catalog ? 'mdi-database-outline' : 'mdi-cloud-off-outline'"
                append-icon="mdi-chevron-down"
                link
              >
                {{ catalog ? sourceLabel : 'No data' }}
              </v-chip>
            </template>
            <v-card min-width="260" rounded="lg">
              <v-card-title class="text-subtitle-2 pb-0">Data source</v-card-title>
              <v-list density="compact" nav>
                <v-list-item
                  v-for="option in dataSourceOptions"
                  :key="option.value"
                  :title="option.title"
                  :active="settings.dataSource === option.value"
                  :prepend-icon="settings.dataSource === option.value ? 'mdi-radiobox-marked' : 'mdi-radiobox-blank'"
                  rounded="lg"
                  @click="chooseSource(option.value)"
                />
              </v-list>
              <v-divider />
              <v-list density="compact" nav>
                <v-list-item
                  prepend-icon="mdi-refresh"
                  title="Refresh data"
                  subtitle="Clear the cache and download again"
                  rounded="lg"
                  @click="refreshData"
                />
              </v-list>
            </v-card>
          </v-menu>

          <v-chip v-if="catalog" size="small" variant="tonal" prepend-icon="mdi-satellite-variant" class="count-chip">
            {{ catalog.count.toLocaleString() }}
            <span class="d-none d-sm-inline ms-1">satellites</span>
          </v-chip>
          <v-chip
            v-if="catalog?.usedFallback"
            size="small"
            variant="tonal"
            color="warning"
            prepend-icon="mdi-alert-outline"
            class="count-chip"
          >
            Backup source
          </v-chip>
        </template>
      </div>

      <!-- Clock -->
      <div class="clock" aria-label="Current UTC time">
        <div class="clock-time">{{ utcTime }}</div>
        <div class="clock-caption">{{ utcDate }} · UTC</div>
      </div>

      <!-- Fullscreen -->
      <v-btn
        variant="text"
        size="small"
        icon
        class="fullscreen"
        :aria-label="isFullscreen ? 'Exit full screen' : 'Enter full screen'"
        @click="toggleFullscreen"
      >
        <v-icon :icon="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'" />
        <v-tooltip activator="parent" location="bottom">{{ isFullscreen ? 'Exit full screen' : 'Full screen' }}</v-tooltip>
      </v-btn>

      <!-- Theme toggle -->
      <v-btn
        variant="tonal"
        size="small"
        icon
        :aria-label="isDark ? 'Switch to light theme' : 'Switch to dark theme'"
        @click="isDark = !isDark"
      >
        <v-icon :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'" />
        <v-tooltip activator="parent" location="bottom">{{ isDark ? 'Light theme' : 'Dark theme' }}</v-tooltip>
      </v-btn>
    </div>
  </v-app-bar>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSettings } from '@/composables/useSettings'
import { loadSatellites, clearTleCache, SOURCE_LABELS } from '@/services/tle'

const CLOCK_INTERVAL_MS = 1000

const route = useRoute()
const router = useRouter()
const { settings } = useSettings()

const dataSourceOptions = [
  { title: 'CelesTrak (full catalog)', value: 'celestrak' },
  { title: 'SatNOGS (open data)', value: 'satnogs' }
]

const isDark = computed({
  get: () => settings.theme === 'dark',
  set: (value) => {
    settings.theme = value ? 'dark' : 'light'
  }
})

// loadSatellites() shares one request, so the header costs nothing extra
const isLoading = ref(true)
const catalog = ref(null)
// shallowRef: thousands of entries that never mutate
const satellites = shallowRef([])
const sourceLabel = computed(() => SOURCE_LABELS[catalog.value?.source] ?? 'Unknown source')

// Search
const searchField = ref(null)
const searchValue = ref(null)

function openSatellite(id) {
  if (!id) return
  router.push({ path: '/globe', query: { sat: id } })
  // Clear after the navigation so the box is ready for the next search
  searchValue.value = null
  searchField.value?.blur()
}

function onKeydown(event) {
  const target = event.target
  const isTyping = target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  if (event.key === '/' && !isTyping && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    searchField.value?.focus()
  }
}

// Data source: pages load their data when they open, so a reload applies the change everywhere
function chooseSource(value) {
  if (settings.dataSource === value) return
  settings.dataSource = value
  window.location.reload()
}

function refreshData() {
  clearTleCache()
  window.location.reload()
}

// Fullscreen
const isFullscreen = ref(false)

function syncFullscreen() {
  isFullscreen.value = Boolean(document.fullscreenElement)
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch (error) {
    console.warn('Full screen is not available', error)
  }
}

// UTC clock
const now = ref(new Date())
let clockTimer = null
const utcTime = computed(() => now.value.toISOString().slice(11, 19))
const utcDate = computed(() =>
  now.value.toLocaleDateString(undefined, {
    weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC'
  })
)

onMounted(async () => {
  clockTimer = setInterval(() => { now.value = new Date() }, CLOCK_INTERVAL_MS)
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('fullscreenchange', syncFullscreen)

  try {
    const result = await loadSatellites()
    satellites.value = result.satellites
    catalog.value = {
      count: result.satellites.length,
      source: result.source,
      usedFallback: result.usedFallback
    }
  } catch (error) {
    console.warn('Header could not load the catalog', error)
  } finally {
    isLoading.value = false
  }
})

onBeforeUnmount(() => {
  clearInterval(clockTimer)
  window.removeEventListener('keydown', onKeydown)
  document.removeEventListener('fullscreenchange', syncFullscreen)
})
</script>

<style scoped>
.app-header {
  background: rgba(var(--v-theme-surface), 0.85) !important;
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.header-inner {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 0 20px;
}

.page {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}

.page-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  color: #fff;
  background: linear-gradient(135deg, #4fc3f7, #7e57c2);
  flex: none;
}

.page-title {
  font-weight: 700;
  line-height: 1.15;
}

.page-sub {
  font-size: 0.72rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.search {
  flex: 0 1 300px;
  min-width: 160px;
  margin-left: 12px;
}

.status {
  display: flex;
  align-items: center;
  gap: 8px;
}

.clock {
  text-align: right;
  line-height: 1.15;
}

.clock-time {
  font-size: 1.1rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
}

.clock-caption {
  font-size: 0.68rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

/* Progressively drop secondary items on smaller screens */
@media (max-width: 1279px) {
  .page-sub,
  .clock-caption {
    display: none;
  }
}

@media (max-width: 959px) {
  .search,
  .count-chip,
  .fullscreen {
    display: none;
  }
}

@media (max-width: 599px) {
  .header-inner {
    gap: 8px;
    padding: 0 12px;
  }

  .page-title {
    display: none;
  }
}
</style>
