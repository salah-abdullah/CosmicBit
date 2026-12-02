<template>
  <div class="battery-chart" role="img" :aria-label="label">
    <Line :data="chartData" :options="chartOptions" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Chart as ChartJS, type ChartOptions, type TooltipItem } from 'chart.js'
import type { AnnotationOptions } from 'chartjs-plugin-annotation'
import annotationPlugin from 'chartjs-plugin-annotation'
import { Line } from 'vue-chartjs'
import '@/plugins/chart'
import { useChartTheme } from '@/composables/useChartTheme'
import { groupSunlitRuns } from '@/services/sun'
import { formatCount, formatFixed } from '@/utils/format'

ChartJS.register(annotationPlugin)

// `profile` comes from orbitPowerProfile(); `nowLabel` is the text on the line marking the present moment
const props = withDefaults(
  defineProps<{
    profile: { minutes: number[]; litFlags: boolean[]; percents: number[] }
    label?: string
    nowLabel?: string
  }>(),
  { label: 'Battery level', nowLabel: 'Now' }
)

const BATTERY_COLOR = '#4fc3f7'
const SHADOW_FILL = 'rgba(121, 134, 203, 0.22)'
const NOW_COLOR = '#ffd600'

const { textColor, gridColor } = useChartTheme()

const chartData = computed(() => ({
  datasets: [
    {
      data: props.profile.minutes.map((minutes: number, index: number) => ({
        x: minutes,
        y: props.profile.percents[index]
      })),
      borderColor: BATTERY_COLOR,
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 4
    }
  ]
}))

// One box per stretch in Earth's shadow, plus a line at "now"
const annotations = computed(() => {
  const { minutes, litFlags } = props.profile
  const boxes: Record<string, AnnotationOptions> = Object.fromEntries(
    groupSunlitRuns(litFlags)
      .filter(run => !run.isSunlit)
      .map((run, index) => [
        `shadow${index}`,
        {
          type: 'box' as const,
          xMin: minutes[run.start]!,
          xMax: minutes[run.end]!,
          backgroundColor: SHADOW_FILL,
          borderWidth: 0
        }
      ])
  )
  boxes.now = {
    type: 'line' as const,
    xMin: 0,
    xMax: 0,
    borderColor: NOW_COLOR,
    borderWidth: 2,
    borderDash: [6, 4],
    label: {
      display: true,
      content: props.nowLabel,
      position: 'start' as const,
      color: '#000',
      backgroundColor: NOW_COLOR
    }
  }
  return boxes
})

const chartOptions = computed<ChartOptions<'line'>>(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  interaction: { mode: 'nearest', axis: 'x', intersect: false },
  scales: {
    x: {
      type: 'linear' as const,
      min: props.profile.minutes[0],
      max: props.profile.minutes.at(-1),
      grid: { color: gridColor },
      ticks: {
        color: textColor.value,
        maxTicksLimit: 8,
        callback: value => formatCount(Math.round(Number(value)))
      }
    },
    y: {
      min: 0,
      max: 100,
      grid: { color: gridColor },
      ticks: { color: textColor.value, stepSize: 25, callback: value => formatFixed(Number(value), 0, ' %') }
    }
  },
  plugins: {
    legend: { display: false },
    annotation: { annotations: annotations.value },
    tooltip: {
      callbacks: {
        title: (items: TooltipItem<'line'>[]) => formatFixed(items[0]!.parsed.x, 0, ' min'),
        label: (item: TooltipItem<'line'>) => formatFixed(item.parsed.y, 0, ' %')
      }
    }
  }
}))
</script>

<style scoped>
.battery-chart {
  height: 220px;
}
</style>
