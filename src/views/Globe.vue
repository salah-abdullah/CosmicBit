<template>
  <div class="globe-page">
    <CesiumGlobe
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
      v-if="hoveredSatellite"
      v-bind="hover"
      :satellite="hoveredSatellite"
      :is-selected="hoveredSatellite.id === selectedId"
    />

    <!-- Top-left: satellite picker -->
    <v-card class="glass panel-picker" rounded="xl" elevation="8">
      <div class="panel-heading">
        <v-icon icon="mdi-satellite-variant" color="primary" />
        <span class="text-subtitle-1 font-weight-semibold">Satellite</span>
        <v-chip
          v-if="currentSatellite"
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

      <v-alert
        v-if="errorMessage"
        type="error"
        variant="tonal"
        density="compact"
        class="mt-3"
      >
        {{ errorMessage }}
      </v-alert>

      <div v-if="currentSatellite" class="selected-row mt-3">
        <span class="text-caption text-medium-emphasis">NORAD ID {{ currentSatellite.id }}</span>
        <v-btn
          :to="`/satellites/${currentSatellite.id}`"
          size="x-small"
          variant="tonal"
          append-icon="mdi-arrow-right"
        >
          Overview
        </v-btn>
      </div>

      <!-- Live sky: the whole catalog as points -->
      <v-divider class="my-3" />
      <div class="layer-head">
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
          <v-chip
            v-for="cls in ORBIT_CLASSES"
            :key="cls.key"
            :value="cls.key"
            size="small"
            variant="tonal"
            filter
          >
            <span class="dot" :style="{ backgroundColor: cls.color }" />
            {{ cls.key }} {{ (classCounts[cls.key] ?? 0).toLocaleString() }}
          </v-chip>
        </v-chip-group>
        <v-checkbox
          v-model="watchlistOnly"
          label="Only my watchlist"
          density="compact"
          hide-details
          color="primary"
        />
      </template>
    </v-card>

    <!-- Top-right: quick controls -->
    <div class="panel-tools glass">
      <v-tooltip text="Reset view" location="left">
        <template #activator="{ props: tip }">
          <v-btn v-bind="tip" icon="mdi-earth" variant="text" @click="globe?.resetView()" />
        </template>
      </v-tooltip>
      <v-tooltip text="Focus satellite" location="left">
        <template #activator="{ props: tip }">
          <v-btn
            v-bind="tip"
            icon="mdi-crosshairs-gps"
            variant="text"
            :disabled="!currentSatellite"
            @click="globe?.focusSatellite()"
          />
        </template>
      </v-tooltip>
      <v-tooltip text="Toggle orbit line" location="left">
        <template #activator="{ props: tip }">
          <v-btn
            v-bind="tip"
            icon="mdi-orbit"
            variant="text"
            :color="settings.showOrbits ? 'primary' : undefined"
            @click="settings.showOrbits = !settings.showOrbits"
          />
        </template>
      </v-tooltip>
      <v-tooltip text="Toggle satellite name" location="left">
        <template #activator="{ props: tip }">
          <v-btn
            v-bind="tip"
            icon="mdi-label-outline"
            variant="text"
            :color="settings.showLabel ? 'primary' : undefined"
            @click="settings.showLabel = !settings.showLabel"
          />
        </template>
      </v-tooltip>
      <v-tooltip text="Settings" location="left">
        <template #activator="{ props: tip }">
          <v-btn v-bind="tip" icon="mdi-cog-outline" variant="text" to="/settings" />
        </template>
      </v-tooltip>
    </div>

  </div>
</template>

<script setup>
import { ref, shallowRef, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CesiumGlobe from '@/components/CesiumGlobe.vue'
import SatelliteTooltip from '@/components/globe/SatelliteTooltip.vue'
import { loadSatellites } from '@/services/tle'
import { ORBIT_CLASSES, classifyOrbit, orbitElements } from '@/services/stats'
import { useSettings } from '@/composables/useSettings'

const DEFAULT_SATELLITE_ID = '25544' // ISS

const UNKNOWN_ORBIT_COLOR = '#9e9e9e'

const route = useRoute()
const router = useRouter()
const { settings } = useSettings()

const globe = ref(null)
const satellites = shallowRef([])
const selectedId = ref('')
const isLoading = ref(true)
const errorMessage = ref('')
// { id, x, y, width, height } while the cursor is over a satellite
const hover = ref(null)

const currentSatellite = computed(() => satelliteById.value.get(selectedId.value))

// Live sky layer: every satellite as a point coloured by orbit class
const orbitFilter = ref(ORBIT_CLASSES.map(cls => cls.key))
const watchlistOnly = ref(false)

const orbitById = computed(() => new Map(satellites.value.map(sat => {
  const elements = orbitElements(sat.tleLine2)
  return [sat.id, elements ? classifyOrbit(elements) : null]
})))

const catalog = computed(() => satellites.value.map(sat => {
  const orbit = orbitById.value.get(sat.id)
  return { ...sat, color: ORBIT_CLASSES.find(cls => cls.key === orbit)?.color ?? UNKNOWN_ORBIT_COLOR }
}))

const classCounts = computed(() => {
  const counts = {}
  for (const orbit of orbitById.value.values()) {
    if (orbit) counts[orbit] = (counts[orbit] ?? 0) + 1
  }
  return counts
})

const visibleIds = computed(() => {
  const classes = new Set(orbitFilter.value)
  const watchlist = new Set(settings.watchlist)
  return new Set(satellites.value
    .filter(sat => classes.has(orbitById.value.get(sat.id)))
    .filter(sat => !watchlistOnly.value || watchlist.has(sat.id))
    .map(sat => sat.id))
})
const visibleCount = computed(() => visibleIds.value.size)

// Keep the selection in the URL so the view can be shared or reloaded
watch(selectedId, (id) => {
  if (id && route.query.sat !== id) router.replace({ query: { ...route.query, sat: id } })
})

const satelliteById = computed(() => new Map(satellites.value.map(sat => [sat.id, sat])))
const hoveredSatellite = computed(() => (hover.value ? satelliteById.value.get(hover.value.id) ?? null : null))

onMounted(async () => {
  try {
    const { satellites: loaded } = await loadSatellites()
    satellites.value = loaded
    // Prefer the satellite linked from another page (?sat=), then the ISS
    const requestedId = String(route.query.sat ?? '')
    const startId = [requestedId, DEFAULT_SATELLITE_ID].find(id =>
      loaded.some(sat => sat.id === id)
    )
    selectedId.value = startId ?? loaded[0]?.id ?? ''
  } catch (error) {
    console.error(error)
    errorMessage.value = 'Unable to load satellite TLE data at this time. Please try again later.'
  } finally {
    isLoading.value = false
  }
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
  padding: 16px;
}

.selected-row,
.layer-head {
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

.panel-heading {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.panel-tools {
  position: absolute;
  right: 20px;
  /* leave room for Cesium's credit bar along the bottom edge */
  bottom: 48px;
  display: flex;
  flex-direction: column;
  padding: 4px;
  border-radius: 16px;
}





</style>
