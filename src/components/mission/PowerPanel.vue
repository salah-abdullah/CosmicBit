<template>
  <PanelCard :title="t('power.title')" :subtitle="t('power.subtitle')">
    <v-skeleton-loader v-if="isLoading" type="image" max-height="220" />
    <template v-else-if="profile">
      <BatteryChart :profile="profile" :label="t('power.chartAria')" :now-label="t('passes.now')" />
      <p class="axis-note">{{ t('power.axisNote') }}</p>
      <ValueTiles :items="tiles" class="mt-2" />

      <v-row dense class="assumptions">
        <v-col v-for="field in POWER_FIELDS" :key="field.key" cols="12" sm="4">
          <label :for="`power-${field.key}`" class="assumption-label">
            {{ t(`power.${field.key}`) }}: {{ formatFixed(power[field.key], 0, ` ${field.unit}`) }}
          </label>
          <v-slider
            :id="`power-${field.key}`"
            v-model="power[field.key]"
            :min="field.min"
            :max="field.max"
            :step="field.step"
            color="primary"
            density="compact"
            hide-details
          />
        </v-col>
      </v-row>
      <p class="assumption-note">{{ t('power.assumptions') }}</p>
    </template>
    <p v-else class="empty">{{ t('power.empty') }}</p>
  </PanelCard>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { twoline2satrec } from 'satellite.js'
import type { Satellite } from '@/types'
import PanelCard from '@/components/common/PanelCard.vue'
import ValueTiles from '@/components/common/ValueTiles.vue'
import BatteryChart from '@/components/mission/BatteryChart.vue'
import { DEFAULT_POWER, type PowerSettings } from '@/services/battery'
import { orbitPowerProfile } from '@/services/power'
import { DASH, formatFixed } from '@/utils/format'

const props = withDefaults(defineProps<{ satellite?: Satellite | null; isLoading?: boolean }>(), {
  satellite: null,
  isLoading: false
})

// Orbits barely change within half a minute, so the chart re-centres on "now" at this pace
const REFRESH_INTERVAL_MS = 30000

// Slider ranges for the three assumptions; `key` is also the property of the power budget
const POWER_FIELDS: { key: keyof PowerSettings; unit: string; min: number; max: number; step: number }[] = [
  { key: 'capacityWh', unit: 'Wh', min: 20, max: 500, step: 10 },
  { key: 'loadW', unit: 'W', min: 10, max: 200, step: 5 },
  { key: 'solarW', unit: 'W', min: 0, max: 400, step: 10 }
]

const { t } = useI18n()
const power: PowerSettings = reactive({ ...DEFAULT_POWER })
const nowMs = ref(Date.now())
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  timer = setInterval(() => {
    nowMs.value = Date.now()
  }, REFRESH_INTERVAL_MS)
})
onBeforeUnmount(() => clearInterval(timer))

const satrec = computed(() =>
  props.satellite ? twoline2satrec(props.satellite.tleLine1, props.satellite.tleLine2) : null
)
const profile = computed(() => (satrec.value ? orbitPowerProfile(satrec.value, nowMs.value, power) : null))

const tiles = computed(() => {
  const summary = profile.value?.summary
  if (!summary) return []
  const changeKey = summary.isLitNow ? 'power.untilShadow' : 'power.untilSunlight'
  return [
    { label: t('power.battery'), value: formatFixed(summary.percentNow, 0, ' %') },
    { label: t('power.state'), value: t(`power.states.${summary.state}`) },
    {
      label: t(changeKey),
      value: summary.minutesToChange === null ? DASH : formatFixed(summary.minutesToChange, 0, ' min')
    },
    { label: t('power.lowest'), value: formatFixed(summary.minPercent, 0, ' %') },
    { label: t('power.sunlitShare'), value: formatFixed(summary.sunlitShare * 100, 0, ' %') }
  ]
})
</script>

<style scoped>
.axis-note,
.assumption-note,
.empty {
  margin: 6px 0 0;
  font-size: 0.75rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.assumptions {
  margin-top: 8px;
}

.assumption-label {
  font-size: 0.8rem;
}
</style>
