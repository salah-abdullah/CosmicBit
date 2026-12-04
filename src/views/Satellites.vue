<template>
  <v-container class="catalog">
    <header class="catalog-header">
      <div>
        <div class="eyebrow">
          <v-icon icon="mdi-satellite-variant" size="small" /> {{ t('catalog.eyebrow') }}
        </div>
        <h1 class="text-h4 font-weight-bold">{{ t('nav.satellites') }}</h1>
        <p class="text-body-2 text-medium-emphasis mt-1">
          {{
            isLoading
              ? t('catalog.loading')
              : t('catalog.count', { shown: formatCount(filtered.length), total: formatCount(rows.length) })
          }}
        </p>
      </div>
      <v-btn to="/globe" variant="tonal" prepend-icon="mdi-earth" rounded="lg">{{
        t('catalog.openGlobe')
      }}</v-btn>
    </header>

    <v-alert v-if="notice" :type="rows.length ? 'warning' : 'error'" variant="tonal" class="mb-4" closable>
      {{ notice }}
    </v-alert>

    <v-text-field
      v-model="search"
      :placeholder="t('catalog.search')"
      prepend-inner-icon="mdi-magnify"
      variant="solo-filled"
      flat
      rounded="lg"
      hide-details
      clearable
      class="mb-3"
    />

    <v-chip-group v-model="orbitFilter" class="filters" selected-class="text-primary" mandatory>
      <v-chip :value="ALL_ORBITS" variant="tonal" filter>{{
        t('catalog.all', { count: formatCount(rows.length) })
      }}</v-chip>
      <v-chip v-for="cls in ORBIT_CLASSES" :key="cls.key" :value="cls.key" variant="tonal" filter>
        <span class="dot" :style="{ backgroundColor: cls.color }" />
        {{ cls.key }} {{ formatCount(counts[cls.key] ?? 0) }}
      </v-chip>
    </v-chip-group>

    <v-card variant="flat" border rounded="xl" class="list-card">
      <EmptyState v-if="isLoading" loading :text="t('catalog.loadingRows')" />
      <EmptyState
        v-else-if="filtered.length === 0"
        :text="rows.length ? t('catalog.noMatch') : t('catalog.noData')"
      />
      <template v-else>
        <CatalogTable v-model:sort-key="sortKey" v-model:sort-desc="sortDesc" :rows="pageRows" />
        <CatalogPager v-model:page="page" v-model:page-size="pageSize" :total="filtered.length" />
      </template>
    </v-card>
  </v-container>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { CatalogValues } from '@/services/catalog'
import EmptyState from '@/components/common/EmptyState.vue'
import CatalogTable from '@/components/satellites/CatalogTable.vue'
import CatalogPager from '@/components/satellites/CatalogPager.vue'
import { useSatelliteCatalog } from '@/composables/useSatelliteCatalog'
import { useDebouncedRef } from '@/composables/useDebouncedRef'
import { ORBIT_CLASSES } from '@/services/stats'
import { ALL_ORBITS, buildCatalogRow, filterCatalogRows, sortCatalogRows } from '@/services/catalog'
import { formatCount } from '@/utils/format'

const DEFAULT_PAGE_SIZE = 50

const route = useRoute()
const { t } = useI18n()
const { satellites, isLoading, errorKey, warningKey } = useSatelliteCatalog()

const notice = computed(() => {
  const key = errorKey.value || warningKey.value
  return key ? t(key) : ''
})
const search = ref(String(route.query.q ?? ''))
const { debounced: debouncedSearch } = useDebouncedRef(search)
const sortKey = ref<'name' | keyof CatalogValues>('name')
const sortDesc = ref(false)
const orbitFilter = ref(ALL_ORBITS)

const rows = computed(() => {
  const now = Date.now()
  return satellites.value.map(sat => buildCatalogRow(sat, now))
})

const counts = computed(() => {
  const result: Record<string, number> = {}
  for (const row of rows.value) {
    if (row.orbit) result[row.orbit] = (result[row.orbit] ?? 0) + 1
  }
  return result
})

const filtered = computed(() => {
  const matches = filterCatalogRows(rows.value, { query: debouncedSearch.value, orbit: orbitFilter.value })
  return sortCatalogRows(matches, sortKey.value, sortDesc.value)
})

// Pagination: only the current page's rows are rendered.
const page = ref(1)
const pageSize = ref(DEFAULT_PAGE_SIZE)
const pageRows = computed(() => {
  const start = (page.value - 1) * pageSize.value
  return filtered.value.slice(start, start + pageSize.value)
})

// A new search, filter, sort or page size starts again at page 1
watch([search, orbitFilter, sortKey, sortDesc, pageSize], () => {
  page.value = 1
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

@media (max-width: 959px) {
  .catalog {
    padding: 20px 16px;
  }
}
</style>
