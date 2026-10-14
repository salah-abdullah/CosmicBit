<template>
  <div class="globe-page">
    <CesiumGlobe
      ref="globe"
      class="globe-canvas"
      :key="selectedId"
      :selectedSatellite="currentSatellite"
      @position-update="position = $event"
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

      <div v-if="currentSatellite" class="text-caption text-medium-emphasis mt-3">
        NORAD ID {{ currentSatellite.id }}
      </div>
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

    <!-- Bottom: live telemetry -->
    <div v-if="currentSatellite" class="panel-telemetry">
      <div v-for="item in telemetry" :key="item.label" class="glass telemetry-tile">
        <v-icon :icon="item.icon" size="small" color="primary" />
        <div>
          <div class="telemetry-label">{{ item.label }}</div>
          <div class="telemetry-value">{{ item.value }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, shallowRef, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import CesiumGlobe from '@/components/CesiumGlobe.vue'
import { loadSatellites } from '@/services/tle'
import { useSettings } from '@/composables/useSettings'
import { formatDistance, formatLatitude, formatLongitude } from '@/utils/format'

const DEFAULT_SATELLITE_ID = '25544' // ISS

const route = useRoute()
const { settings } = useSettings()

const globe = ref(null)
const satellites = shallowRef([])
const selectedId = ref('')
const isLoading = ref(true)
const errorMessage = ref('')
const position = ref({ longitude: 0, latitude: 0, altitude: 0 })

const currentSatellite = computed(() =>
  satellites.value.find(sat => sat.id === selectedId.value)
)

const telemetry = computed(() => [
  {
    label: 'Longitude',
    icon: 'mdi-longitude',
    value: formatLongitude(position.value.longitude, settings.coordinateFormat)
  },
  {
    label: 'Latitude',
    icon: 'mdi-latitude',
    value: formatLatitude(position.value.latitude, settings.coordinateFormat)
  },
  {
    label: 'Altitude',
    icon: 'mdi-arrow-up-bold-circle-outline',
    value: formatDistance(position.value.altitude, settings.distanceUnit)
  }
])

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

.panel-telemetry {
  position: absolute;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  display: flex;
  gap: 12px;
  max-width: calc(100% - 40px);
}

.telemetry-tile {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 150px;
  padding: 10px 16px;
  border-radius: 16px;
}

.telemetry-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.telemetry-value {
  font-size: 1.05rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 599px) {
  .panel-telemetry {
    flex-direction: column;
    gap: 8px;
    bottom: 16px;
  }

  .telemetry-tile {
    min-width: 0;
    padding: 8px 14px;
  }
}
</style>
