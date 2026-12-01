<template>
  <PanelCard live :title="t('detail.livePosition')" :subtitle="t('detail.livePositionSub')">
    <ValueTiles :items="tiles" :columns="2" />
  </PanelCard>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PanelCard from '@/components/common/PanelCard.vue'
import ValueTiles from '@/components/common/ValueTiles.vue'
import { useLiveSatellite } from '@/composables/useLiveSatellite'
import { useSettings } from '@/composables/useSettings'
import { DASH, formatDistanceKm, formatLatitude, formatLongitude, formatSpeed } from '@/utils/format'

const props = defineProps({
  // { id, name, tleLine1, tleLine2 }
  satellite: { type: Object, required: true }
})

const { t } = useI18n()
const { settings } = useSettings()
const { live } = useLiveSatellite(() => props.satellite)

const tiles = computed(() => {
  const position = live.value
  return [
    {
      label: t('fields.latitude'),
      value: position ? formatLatitude(position.lat, settings.coordinateFormat) : DASH
    },
    {
      label: t('fields.longitude'),
      value: position ? formatLongitude(position.lon, settings.coordinateFormat) : DASH
    },
    { label: t('fields.altitude'), value: formatDistanceKm(position?.altKm, settings.distanceUnit) },
    { label: t('fields.velocity'), value: position ? formatSpeed(position.speedKmS) : DASH }
  ]
})
</script>
