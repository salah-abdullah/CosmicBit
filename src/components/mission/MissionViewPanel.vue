<template>
  <PanelCard live :title="satellite ? satellite.name : t('mission.view')" :subtitle="subtitle">
    <template v-if="satellite" #actions>
      <v-btn
        :to="{ path: '/globe', query: { sat: satellite.id } }"
        color="primary"
        size="small"
        variant="flat"
        prepend-icon="mdi-earth"
      >
        {{ t('common.trackIn3d') }}
      </v-btn>
      <v-btn
        :to="`/satellites/${satellite.id}`"
        size="small"
        variant="tonal"
        prepend-icon="mdi-information-outline"
      >
        {{ t('common.details') }}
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
    <p v-else class="empty">{{ t('mission.viewEmpty') }}</p>
  </PanelCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Satellite } from '@/types'
import PanelCard from '@/components/common/PanelCard.vue'
import ValueTiles from '@/components/common/ValueTiles.vue'
import GroundTrackMap from '@/components/mission/GroundTrackMap.vue'
import { classifyOrbit, orbitElements, tleDetails } from '@/services/stats'
import { useLiveSatellite } from '@/composables/useLiveSatellite'
import { useSettings } from '@/composables/useSettings'
import {
  DASH,
  formatAge,
  formatDistanceKm,
  formatFixed,
  formatLatitude,
  formatLongitude,
  formatSpeed
} from '@/utils/format'

// `fleet`: other watched satellites as map dots
const props = withDefaults(
  defineProps<{
    satellite?: Satellite | null
    fleet?: { id: string; label: string; lat: number; lon: number }[]
    isLoading?: boolean
  }>(),
  { satellite: null, fleet: () => [], isLoading: false }
)

const emit = defineEmits<{ select: [id: string] }>()

const { t } = useI18n()
const { settings } = useSettings()
const { live, track } = useLiveSatellite(() => props.satellite)

const subtitle = computed(() =>
  props.satellite ? t('mission.viewSub', { id: props.satellite.id }) : t('mission.selectHint')
)

const telemetry = computed(() => {
  const sat = props.satellite
  const elements = sat ? orbitElements(sat.tleLine2) : null
  const details = sat ? tleDetails(sat.tleLine1) : null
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
    { label: t('fields.velocity'), value: position ? formatSpeed(position.speedKmS) : DASH },
    { label: t('fields.orbitClass'), value: elements ? classifyOrbit(elements) : DASH },
    { label: t('fields.period'), value: formatFixed(elements?.periodMin, 1, ' min') },
    { label: t('fields.inclination'), value: formatFixed(elements?.inclination, 2, '°') },
    { label: t('fields.eccentricity'), value: formatFixed(elements?.eccentricity, 4) },
    { label: t('fields.launch'), value: details?.designator || DASH },
    { label: t('fields.tleAge'), value: formatAge(details?.ageDays) }
  ]
})
</script>

<style scoped>
.empty {
  padding: 16px 0;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
