<template>
  <PanelCard live :title="satellite ? satellite.name : 'Mission view'" :subtitle="subtitle">
    <template v-if="satellite" #actions>
      <v-btn
        :to="{ path: '/globe', query: { sat: satellite.id } }"
        color="primary"
        size="small"
        variant="flat"
        prepend-icon="mdi-earth"
      >
        Track in 3D
      </v-btn>
      <v-btn
        :to="`/satellites/${satellite.id}`"
        size="small"
        variant="tonal"
        prepend-icon="mdi-information-outline"
      >
        Details
      </v-btn>
    </template>

    <v-skeleton-loader v-if="isLoading" type="image" max-height="280" />
    <template v-else-if="satellite">
      <GroundTrackMap
        :track="track"
        :position="live"
        :label="satellite.name"
        :fleet="fleet"
        @select="emit('select', $event)"
      />
      <ValueTiles :items="telemetry" class="mt-3" />
    </template>
    <p v-else class="empty">
      Add satellites to the watchlist to see their live position, ground track and orbit here.
    </p>
  </PanelCard>
</template>

<script setup>
import { computed } from 'vue'
import PanelCard from '@/components/common/PanelCard.vue'
import ValueTiles from '@/components/common/ValueTiles.vue'
import GroundTrackMap from '@/components/mission/GroundTrackMap.vue'
import { classifyOrbit, orbitElements, tleDetails } from '@/services/stats'
import { useLiveSatellite } from '@/composables/useLiveSatellite'
import { useSettings } from '@/composables/useSettings'
import { DASH, formatAge, formatDistanceKm, formatLatitude, formatLongitude, formatSpeed } from '@/utils/format'

const props = defineProps({
  // { id, name, tleLine1, tleLine2 } or null
  satellite: { type: Object, default: null },
  // Other watched satellites as map dots: [{ id, label, lat, lon }]
  fleet: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false }
})

const emit = defineEmits(['select'])

const { settings } = useSettings()
const { live, track } = useLiveSatellite(() => props.satellite)

const subtitle = computed(() =>
  props.satellite
    ? `NORAD ${props.satellite.id} · live · previous, current and next orbit`
    : 'Select a satellite from the watchlist'
)

const telemetry = computed(() => {
  const sat = props.satellite
  const elements = sat ? orbitElements(sat.tleLine2) : null
  const details = sat ? tleDetails(sat.tleLine1) : null
  const position = live.value
  return [
    { label: 'Latitude', value: position ? formatLatitude(position.lat, settings.coordinateFormat) : DASH },
    { label: 'Longitude', value: position ? formatLongitude(position.lon, settings.coordinateFormat) : DASH },
    { label: 'Altitude', value: formatDistanceKm(position?.altKm, settings.distanceUnit) },
    { label: 'Velocity', value: position ? formatSpeed(position.speedKmS) : DASH },
    { label: 'Orbit class', value: elements ? classifyOrbit(elements) : DASH },
    { label: 'Period', value: elements ? `${elements.periodMin.toFixed(1)} min` : DASH },
    { label: 'Inclination', value: elements ? `${elements.inclination.toFixed(2)}°` : DASH },
    { label: 'Eccentricity', value: elements ? elements.eccentricity.toFixed(4) : DASH },
    { label: 'Launch', value: details?.designator || DASH },
    { label: 'TLE age', value: formatAge(details?.ageDays) }
  ]
})
</script>

<style scoped>
.empty {
  padding: 16px 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
