<template>
  <PanelCard live title="Live position" subtitle="Propagated in your browser every second">
    <ValueTiles :items="tiles" :columns="2" />
  </PanelCard>
</template>

<script setup>
import { computed } from 'vue'
import PanelCard from '@/components/common/PanelCard.vue'
import ValueTiles from '@/components/common/ValueTiles.vue'
import { useLiveSatellite } from '@/composables/useLiveSatellite'
import { useSettings } from '@/composables/useSettings'
import { DASH, formatDistanceKm, formatLatitude, formatLongitude, formatSpeed } from '@/utils/format'

const props = defineProps({
  // { id, name, tleLine1, tleLine2 }
  satellite: { type: Object, required: true }
})

const { settings } = useSettings()
const { live } = useLiveSatellite(() => props.satellite)

const tiles = computed(() => {
  const position = live.value
  return [
    { label: 'Latitude', value: position ? formatLatitude(position.lat, settings.coordinateFormat) : DASH },
    { label: 'Longitude', value: position ? formatLongitude(position.lon, settings.coordinateFormat) : DASH },
    { label: 'Altitude', value: formatDistanceKm(position?.altKm, settings.distanceUnit) },
    { label: 'Velocity', value: position ? formatSpeed(position.speedKmS) : DASH }
  ]
})
</script>
