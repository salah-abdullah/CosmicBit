<template>
  <div class="chart" role="img" :aria-label="label">
    <Bar :data="chartData" :options="chartOptions" :plugins="[valueLabels]" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Chart, ScriptableContext, TooltipItem } from 'chart.js'
import { Bar } from 'vue-chartjs'
import '@/plugins/chart'
import { useChartTheme } from '@/composables/useChartTheme'
import { formatCount } from '@/utils/format'

// `gradient`: top and bottom color of each bar
const props = withDefaults(
  defineProps<{
    items: { label: string; value: number; title?: string }[]
    label?: string
    gradient?: [string, string]
    showValues?: boolean
  }>(),
  { label: 'Bar chart', gradient: () => ['#4fc3f7', '#7e57c2'], showValues: false }
)

const BAR_RADIUS = 6
const VALUE_LABEL_FONT = '11px sans-serif'
const VALUE_LABEL_GAP_PX = 4
const MAX_TICKS = 5
const MAX_LABEL_TILT_DEG = 45

const { textColor, gridColor } = useChartTheme()

function barGradient({ chart }: ScriptableContext<'bar'>) {
  const area = chart.chartArea
  const [top, bottom] = props.gradient
  if (!area) return top // the first pass runs before the chart has a size
  const fill = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom)
  fill.addColorStop(0, top)
  fill.addColorStop(1, bottom)
  return fill
}

const chartData = computed(() => ({
  labels: props.items.map(item => item.label),
  datasets: [
    {
      // An empty bar is left out, so a zero never shows as a sliver
      data: props.items.map(item => item.value || null),
      backgroundColor: barGradient,
      borderRadius: { topLeft: BAR_RADIUS, topRight: BAR_RADIUS },
      borderSkipped: false,
      maxBarThickness: 48
    }
  ]
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  // room above the tallest bar for its value label
  layout: { padding: { top: props.showValues ? 18 : 4 } },
  scales: {
    x: {
      grid: { display: false },
      border: { color: gridColor },
      // every category keeps its label; they tilt when they do not fit side by side
      ticks: { color: textColor.value, maxRotation: MAX_LABEL_TILT_DEG, autoSkip: false, font: { size: 11 } }
    },
    y: {
      beginAtZero: true,
      grid: { color: gridColor },
      border: { display: false },
      ticks: {
        color: textColor.value,
        maxTicksLimit: MAX_TICKS,
        font: { size: 11 },
        callback: (value: string | number) => formatCount(Number(value))
      }
    }
  },
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        title: (items: TooltipItem<'bar'>[]) => props.items[items[0]!.dataIndex]?.title ?? items[0]!.label,
        label: (item: TooltipItem<'bar'>) => formatCount(item.parsed.y ?? 0)
      }
    }
  }
}))

// Writes each bar's value above it, including 0 for an empty bar
const valueLabels = {
  id: 'valueLabels',
  afterDatasetsDraw(chart: Chart) {
    if (!props.showValues) return
    const { ctx, scales } = chart
    ctx.save()
    ctx.font = VALUE_LABEL_FONT
    ctx.fillStyle = textColor.value
    ctx.textAlign = 'center'
    ctx.textBaseline = 'bottom'
    chart.getDatasetMeta(0).data.forEach((bar, index: number) => {
      const value = props.items[index]?.value ?? 0
      ctx.fillText(formatCount(value), bar.x, scales.y!.getPixelForValue(value) - VALUE_LABEL_GAP_PX)
    })
    ctx.restore()
  }
}
</script>

<style scoped>
.chart {
  height: 190px;
}
</style>
