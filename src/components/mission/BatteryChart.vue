<template>
  <div class="battery-chart" role="img" :aria-label="label">
    <Line :data="chartData" :options="chartOptions" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useTheme } from 'vuetify'
import { Chart as ChartJS, LinearScale, LineElement, LineController, PointElement, Tooltip } from 'chart.js'
import annotationPlugin from 'chartjs-plugin-annotation'
import { Line } from 'vue-chartjs'
import { sunlitRuns } from '@/services/sun'
import { formatCount, formatFixed } from '@/utils/format'

ChartJS.register(LineController, LineElement, PointElement, LinearScale, Tooltip, annotationPlugin)

const props = defineProps({
  // From orbitPowerProfile(): { minutes, litFlags, percents }
  profile: { type: Object, required: true },
  label: { type: String, default: 'Battery level' },
  // Text on the line marking the present moment
  nowLabel: { type: String, default: 'Now' }
})

const BATTERY_COLOR = '#4fc3f7'
const SHADOW_FILL = 'rgba(121, 134, 203, 0.22)'
const GRID_COLOR = 'rgba(128, 128, 128, 0.2)'
const NOW_COLOR = '#ffd600'

const theme = useTheme()
const textColor = computed(() => theme.current.value.colors['on-surface'])

const chartData = computed(() => ({
  datasets: [{
    data: props.profile.minutes.map((minutes, index) => ({ x: minutes, y: props.profile.percents[index] })),
    borderColor: BATTERY_COLOR,
    borderWidth: 2,
    pointRadius: 0,
    pointHoverRadius: 4
  }]
}))

// One box per stretch in Earth's shadow, plus a line at "now"
const annotations = computed(() => {
  const { minutes, litFlags } = props.profile
  const boxes = Object.fromEntries(
    sunlitRuns(litFlags)
      .filter(run => !run.isSunlit)
      .map((run, index) => [`shadow${index}`, {
        type: 'box',
        xMin: minutes[run.start],
        xMax: minutes[run.end],
        backgroundColor: SHADOW_FILL,
        borderWidth: 0
      }])
  )
  boxes.now = {
    type: 'line',
    xMin: 0,
    xMax: 0,
    borderColor: NOW_COLOR,
    borderWidth: 2,
    borderDash: [6, 4],
    label: { display: true, content: props.nowLabel, position: 'start', color: '#000', backgroundColor: NOW_COLOR }
  }
  return boxes
})

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: false,
  interaction: { mode: 'nearest', axis: 'x', intersect: false },
  scales: {
    x: {
      type: 'linear',
      min: props.profile.minutes[0],
      max: props.profile.minutes.at(-1),
      grid: { color: GRID_COLOR },
      ticks: { color: textColor.value, maxTicksLimit: 8, callback: value => formatCount(Math.round(value)) }
    },
    y: {
      min: 0,
      max: 100,
      grid: { color: GRID_COLOR },
      ticks: { color: textColor.value, stepSize: 25, callback: value => formatFixed(value, 0, ' %') }
    }
  },
  plugins: {
    legend: { display: false },
    annotation: { annotations: annotations.value },
    tooltip: {
      callbacks: {
        title: items => formatFixed(items[0].parsed.x, 0, ' min'),
        label: item => formatFixed(item.parsed.y, 0, ' %')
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
