<template>
  <div class="donut-wrap">
    <div class="donut" role="img" :aria-label="t('home.orbitClassesAria')">
      <Doughnut :data="chartData" :options="chartOptions" />
      <div class="donut-center">
        <strong class="donut-total">{{ formatCount(total) }}</strong>
        <span class="donut-caption">{{ t('common.satellites') }}</span>
      </div>
    </div>

    <ul class="donut-legend">
      <li v-for="slice in slices" :key="slice.key">
        <span class="swatch" :style="{ backgroundColor: slice.color }" />
        <span class="legend-name">
          <strong>{{ slice.key }}</strong>
          <small>{{ t(`orbit.${slice.key}.short`) }}</small>
        </span>
        <span class="legend-value">
          {{ formatCount(slice.value) }}
          <small>{{ formatFixed(slice.percent, 1, ' %') }}</small>
        </span>
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { TooltipItem } from 'chart.js'
import { Doughnut } from 'vue-chartjs'
import '@/plugins/chart'
import { ORBIT_CLASSES } from '@/services/stats'
import { formatCount, formatFixed } from '@/utils/format'

const props = defineProps<{ counts: Record<string, number> }>()

const { t } = useI18n()

const DONUT_CUTOUT = '70%'
const SLICE_GAP_PX = 2
const HOVER_GROW_PX = 4

const total = computed(() => ORBIT_CLASSES.reduce((sum, { key }) => sum + (props.counts[key] ?? 0), 0))

const slices = computed(() =>
  ORBIT_CLASSES.map(({ key, color }) => {
    const value = props.counts[key] ?? 0
    return { key, color, value, percent: total.value ? (value / total.value) * 100 : 0 }
  })
)

const chartData = computed(() => ({
  labels: slices.value.map(slice => slice.key),
  datasets: [
    {
      data: slices.value.map(slice => slice.value),
      backgroundColor: slices.value.map(slice => slice.color),
      borderWidth: 0,
      spacing: SLICE_GAP_PX,
      hoverOffset: HOVER_GROW_PX
    }
  ]
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: DONUT_CUTOUT,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        title: (items: TooltipItem<'doughnut'>[]) =>
          `${items[0]!.label} · ${t(`orbit.${items[0]!.label}.short`)}`,
        label: (item: TooltipItem<'doughnut'>) =>
          `${formatCount(item.parsed)} (${formatFixed(slices.value[item.dataIndex]?.percent, 1, ' %')})`
      }
    }
  }
}))
</script>

<style scoped>
.donut-wrap {
  display: flex;
  align-items: center;
  gap: 16px;
}

.donut {
  position: relative;
  width: 112px;
  height: 112px;
  flex: none;
}

/* the chart is a canvas, so the total sits on top of its hole */
.donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  line-height: 1.2;
}

.donut-total {
  font-size: 0.95rem;
  font-weight: 700;
}

.donut-caption {
  font-size: 0.45rem;
  opacity: 0.7;
}

.donut-legend {
  flex: 1 1 0;
  min-width: 0;
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 8px;
}

.donut-legend li {
  display: flex;
  align-items: center;
  gap: 10px;
}

.swatch {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  flex: none;
}

.legend-name {
  display: flex;
  flex-direction: column;
  flex: 1;
  line-height: 1.2;
}

.legend-name small,
.legend-value small {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.legend-value {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
</style>
