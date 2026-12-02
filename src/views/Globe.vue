<template>
  <div class="globe-page">
    <EarthGlobe
      ref="globe"
      class="globe-canvas"
      :selected-satellite="currentSatellite"
      :catalog="settings.showCatalog ? catalog : []"
      :visible-ids="visibleIds"
      @select="selectedId = $event"
      @hover="hover = $event"
    />

    <!-- Overview of the satellite under the cursor -->
    <SatelliteTooltip
      v-if="hoveredSatellite && hover"
      :x="hover.x"
      :y="hover.y"
      :width="hover.width"
      :height="hover.height"
      :satellite="hoveredSatellite"
      :is-selected="hoveredSatellite.id === selectedId"
    />

    <!-- Top-left: satellite picker and live sky filters -->
    <SatellitePicker
      v-model:selected-id="selectedId"
      v-model:orbit-filter="orbitFilter"
      v-model:watchlist-only="watchlistOnly"
      class="glass panel-picker"
      :satellites="satellites"
      :current="currentSatellite"
      :is-loading="isLoading"
      :error-message="errorKey ? t(errorKey) : ''"
      :class-counts="classCounts"
      :visible-count="visibleIds.size"
    />

    <!-- Bottom-right: quick controls -->
    <GlobeToolbar
      class="glass panel-tools"
      :can-focus="Boolean(currentSatellite)"
      @reset-view="globe?.resetView()"
      @focus-satellite="globe?.focusSatellite()"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import type { OrbitClass } from '@/types'
import EarthGlobe from '@/components/globe/EarthGlobe.vue'
import SatelliteTooltip from '@/components/globe/SatelliteTooltip.vue'
import SatellitePicker from '@/components/globe/SatellitePicker.vue'
import GlobeToolbar from '@/components/globe/GlobeToolbar.vue'
import { ORBIT_CLASSES, orbitClassOf, orbitColor } from '@/services/stats'
import { useSatelliteCatalog } from '@/composables/useSatelliteCatalog'
import { useSettings } from '@/composables/useSettings'

const DEFAULT_SATELLITE_ID = '25544' // ISS

const route = useRoute()
const router = useRouter()
const { settings } = useSettings()
const { t } = useI18n()
const { satellites, isLoading, errorKey, ready } = useSatelliteCatalog()

const globe = ref<InstanceType<typeof EarthGlobe> | null>(null)
const selectedId = ref('')
// { id, x, y, width, height } while the cursor is over a satellite
const hover = ref<{ id: string; x: number; y: number; width: number; height: number } | null>(null)

const satelliteById = computed(() => new Map(satellites.value.map(sat => [sat.id, sat] as const)))
const currentSatellite = computed(() => satelliteById.value.get(selectedId.value))
const hoveredSatellite = computed(() =>
  hover.value ? (satelliteById.value.get(hover.value.id) ?? null) : null
)

// Live sky layer: every satellite as a point coloured by orbit class
const orbitFilter = ref<string[]>(ORBIT_CLASSES.map(cls => cls.key))
const watchlistOnly = ref(false)

const orbitById = computed(
  () => new Map(satellites.value.map(sat => [sat.id, orbitClassOf(sat.tleLine2)] as const))
)

const catalog = computed(() =>
  satellites.value.map(sat => ({ ...sat, color: orbitColor(orbitById.value.get(sat.id)) }))
)

const classCounts = computed(() => {
  const counts: Partial<Record<OrbitClass, number>> = {}
  for (const orbit of orbitById.value.values()) {
    if (orbit) counts[orbit] = (counts[orbit] ?? 0) + 1
  }
  return counts
})

const visibleIds = computed(() => {
  const classes = new Set(orbitFilter.value)
  const watchlist = new Set(settings.watchlist)
  return new Set(
    satellites.value
      .filter(sat => classes.has(orbitById.value.get(sat.id) ?? ''))
      .filter(sat => !watchlistOnly.value || watchlist.has(sat.id))
      .map(sat => sat.id)
  )
})

// Keep the selection in the URL so the view can be shared or reloaded
watch(selectedId, id => {
  if (id && route.query.sat !== id) router.replace({ query: { ...route.query, sat: id } })
})

// Prefer the satellite linked from another page (?sat=), then the ISS
ready.then(() => {
  const loaded = satellites.value
  const requestedId = String(route.query.sat ?? '')
  const startId = [requestedId, DEFAULT_SATELLITE_ID].find(id => satelliteById.value.has(id))
  selectedId.value = startId ?? loaded[0]?.id ?? ''
})
</script>

<style scoped>
.globe-page {
  position: relative;
  width: 100%;
  height: calc(100vh - var(--v-layout-top, 0px));
  overflow: hidden;
  background: #000;
}

.globe-canvas {
  position: absolute;
  inset: 0;
}

/* Frosted-glass surface used by every floating panel */
.glass {
  background: rgba(var(--v-theme-surface), 0.72);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(var(--v-border-color), 0.18);
}

.panel-picker {
  position: absolute;
  top: 20px;
  left: 20px;
  width: min(340px, calc(100% - 40px));
}

.panel-tools {
  position: absolute;
  right: 20px;
  /* leave room for the map credit along the bottom edge */
  bottom: 48px;
}
</style>
