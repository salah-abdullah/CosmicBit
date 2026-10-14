<template>
  <div class="donut-wrap">
    <svg viewBox="0 0 120 120" class="donut" role="img" aria-label="Satellites by orbit class">
      <circle cx="60" cy="60" :r="RADIUS" class="donut-track" />
      <circle
        v-for="slice in slices"
        :key="slice.key"
        cx="60"
        cy="60"
        :r="RADIUS"
        class="donut-slice"
        :stroke="slice.color"
        :stroke-dasharray="`${slice.length} ${CIRCUMFERENCE - slice.length}`"
        :stroke-dashoffset="-slice.offset"
      />
      <text x="60" y="58" text-anchor="middle" class="donut-total">{{ total.toLocaleString() }}</text>
      <text x="60" y="72" text-anchor="middle" class="donut-caption">satellites</text>
    </svg>

    <ul class="donut-legend">
      <li v-for="slice in slices" :key="slice.key">
        <span class="swatch" :style="{ backgroundColor: slice.color }" />
        <span class="legend-name">
          <strong>{{ slice.key }}</strong>
          <small>{{ slice.label }}</small>
        </span>
        <span class="legend-value">
          {{ slice.value.toLocaleString() }}
          <small>{{ slice.percent }}%</small>
        </span>
      </li>
    </ul>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { ORBIT_CLASSES } from '@/services/stats'

const props = defineProps({
  // { LEO: n, MEO: n, GEO: n, HEO: n }
  counts: { type: Object, required: true }
})

const RADIUS = 46
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

const total = computed(() =>
  ORBIT_CLASSES.reduce((sum, { key }) => sum + (props.counts[key] ?? 0), 0)
)

const slices = computed(() => {
  let offset = 0
  return ORBIT_CLASSES.map(({ key, label, color }) => {
    const value = props.counts[key] ?? 0
    const fraction = total.value ? value / total.value : 0
    const slice = {
      key,
      label,
      color,
      value,
      percent: (fraction * 100).toFixed(1),
      length: fraction * CIRCUMFERENCE,
      offset
    }
    offset += slice.length
    return slice
  })
})
</script>

<style scoped>
.donut-wrap {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.donut {
  width: 180px;
  height: 180px;
  flex: none;
  transform: rotate(-90deg);
}

.donut-track {
  fill: none;
  stroke: rgba(var(--v-border-color), 0.15);
  stroke-width: 14;
}

.donut-slice {
  fill: none;
  stroke-width: 14;
  transition: stroke-dasharray 0.6s ease;
}

/* text is un-rotated so it stays upright */
.donut-total,
.donut-caption {
  transform: rotate(90deg);
  transform-origin: 60px 60px;
  fill: rgb(var(--v-theme-on-surface));
}

.donut-total {
  font-size: 15px;
  font-weight: 700;
}

.donut-caption {
  font-size: 7px;
  opacity: 0.7;
}

.donut-legend {
  flex: 1 1 200px;
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 12px;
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
