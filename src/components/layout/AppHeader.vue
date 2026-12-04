<template>
  <v-app-bar flat height="64" class="app-header">
    <div class="header-inner">
      <!-- Current page (the brand is at the top of the sidebar) -->
      <div class="page">
        <div class="page-title">{{ route.meta.titleKey ? t(route.meta.titleKey) : 'CosmicBit' }}</div>
        <div class="page-sub">{{ t('app.tagline') }}</div>
      </div>

      <!-- Quick search: jump straight to a satellite on the globe -->
      <v-autocomplete
        ref="searchFieldEl"
        v-model="searchValue"
        v-model:search="searchText"
        :items="searchItems"
        no-filter
        item-title="name"
        item-value="id"
        :disabled="satellites.length === 0"
        :placeholder="t('header.search')"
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
        <v-chip v-if="isLoading" size="small" variant="tonal">{{ t('header.loadingCatalog') }}</v-chip>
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
                {{ catalog ? sourceLabel : t('header.noData') }}
              </v-chip>
            </template>
            <v-card min-width="260" rounded="lg">
              <v-card-title class="text-subtitle-2 pb-0">{{ t('header.dataSource') }}</v-card-title>
              <v-list density="compact" nav>
                <v-list-item
                  v-for="option in dataSourceOptions"
                  :key="option.value"
                  :title="t(option.titleKey)"
                  :active="settings.dataSource === option.value"
                  :prepend-icon="
                    settings.dataSource === option.value ? 'mdi-radiobox-marked' : 'mdi-radiobox-blank'
                  "
                  rounded="lg"
                  @click="chooseSource(option.value)"
                />
              </v-list>
              <v-divider />
              <v-list density="compact" nav>
                <v-list-item
                  prepend-icon="mdi-refresh"
                  :title="t('header.refresh')"
                  :subtitle="t('header.refreshHint')"
                  rounded="lg"
                  @click="refreshData"
                />
              </v-list>
            </v-card>
          </v-menu>

          <v-chip
            v-if="catalog"
            size="small"
            variant="tonal"
            prepend-icon="mdi-satellite-variant"
            class="count-chip"
          >
            {{ formatCount(catalog.count) }}
            <span class="d-none d-sm-inline ms-1">{{ t('common.satellites') }}</span>
          </v-chip>
          <v-chip
            v-if="catalog?.usedFallback"
            size="small"
            variant="tonal"
            color="warning"
            prepend-icon="mdi-alert-outline"
            class="count-chip"
          >
            {{ t('header.backupSource') }}
          </v-chip>
        </template>
      </div>

      <!-- Clock -->
      <div class="clock" :aria-label="t('header.utcTime')">
        <div class="clock-time">{{ utcTime }}</div>
        <div class="clock-caption">{{ utcDate }} · UTC</div>
      </div>

      <!-- Fullscreen -->
      <v-btn
        variant="text"
        size="small"
        icon
        class="fullscreen"
        :aria-label="isFullscreen ? t('header.exitFullscreen') : t('header.enterFullscreen')"
        @click="toggleFullscreen"
      >
        <v-icon :icon="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'" />
        <v-tooltip activator="parent" location="bottom">{{
          isFullscreen ? t('header.exitFullscreen') : t('header.fullscreen')
        }}</v-tooltip>
      </v-btn>

      <!-- Theme toggle -->
      <v-btn
        variant="tonal"
        size="small"
        icon
        :aria-label="isDark ? t('header.toLight') : t('header.toDark')"
        @click="isDark = !isDark"
      >
        <v-icon :icon="isDark ? 'mdi-weather-sunny' : 'mdi-weather-night'" />
        <v-tooltip activator="parent" location="bottom">{{
          isDark ? t('header.lightTheme') : t('header.darkTheme')
        }}</v-tooltip>
      </v-btn>
    </div>
  </v-app-bar>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, useTemplateRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useSettings } from '@/composables/useSettings'
import { useSatelliteSearch } from '@/composables/useSatelliteSearch'
import { useSatelliteCatalog, CATALOG_QUERY_KEY } from '@/composables/useSatelliteCatalog'
import { clearTleCache } from '@/services/tle'
import { queryClient } from '@/plugins/queryClient'
import { formatCount } from '@/utils/format'

const CLOCK_INTERVAL_MS = 1000

const route = useRoute()
const router = useRouter()
const { t, te, locale } = useI18n()
const { settings } = useSettings()

const dataSourceOptions = [
  { titleKey: 'sources.celestrakOption', value: 'celestrak' },
  { titleKey: 'sources.satnogsOption', value: 'satnogs' }
]

const isDark = computed({
  get: () => settings.theme === 'dark',
  set: (value: boolean) => {
    settings.theme = value ? 'dark' : 'light'
  }
})

// The catalog query is shared with the pages, so the header costs nothing extra
const { satellites, source, isFetching: isLoading, warningKey } = useSatelliteCatalog()
// null while there is nothing to show (still loading or failed)
const catalog = computed(() =>
  satellites.value.length === 0
    ? null
    : { count: satellites.value.length, source: source.value, usedFallback: Boolean(warningKey.value) }
)
const sourceLabel = computed(() => {
  const key = `sources.${catalog.value?.source}`
  return te(key) ? t(key) : t('sources.unknown')
})

// Search
const searchField = useTemplateRef<{ blur: () => void; focus: () => void }>('searchFieldEl')
const searchValue = ref<string | null>(null)
const { searchText, items: searchItems } = useSatelliteSearch(satellites)

function openSatellite(id: string | null) {
  if (!id) return
  router.push({ path: '/globe', query: { sat: id } })
  // Clear after the navigation so the box is ready for the next search
  searchValue.value = null
  searchField.value?.blur()
}

function onKeydown(event: KeyboardEvent) {
  const target = event.target
  const isTyping =
    target instanceof HTMLElement &&
    (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))
  if (event.key === '/' && !isTyping && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    searchField.value?.focus()
  }
}

// Data source: the catalog query is keyed by it, so every page loads the new source
function chooseSource(value: string) {
  settings.dataSource = value
}

// Drop the saved copy and fetch again; the pages update in place
function refreshData() {
  clearTleCache()
  queryClient.invalidateQueries({ queryKey: [CATALOG_QUERY_KEY] })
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
let clockTimer: ReturnType<typeof setInterval> | undefined
const utcTime = computed(() => now.value.toISOString().slice(11, 19))
const utcDate = computed(() =>
  now.value.toLocaleDateString(locale.value, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC'
  })
)

onMounted(() => {
  clockTimer = setInterval(() => {
    now.value = new Date()
  }, CLOCK_INTERVAL_MS)
  window.addEventListener('keydown', onKeydown)
  document.addEventListener('fullscreenchange', syncFullscreen)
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
  min-width: 0;
}

.page-title {
  font-weight: 700;
  line-height: 1.15;
  white-space: nowrap;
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
