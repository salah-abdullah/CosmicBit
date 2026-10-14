<template>
  <div class="chart" role="img" :aria-label="label">
    <div
      v-for="item in items"
      :key="item.label"
      class="col"
      :title="`${item.title ?? item.label}: ${formatCount(item.value)}`"
    >
      <div class="plot">
        <span v-if="showValues" class="val" :style="{ bottom: heightOf(item) }">
          {{ formatCount(item.value) }}
        </span>
        <span class="bar" :style="{ height: heightOf(item), background: color }" />
      </div>
      <span class="lbl">{{ item.label }}</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { formatCount } from '@/utils/format'

const props = defineProps({
  // [{ label, value, title? }]
  items: { type: Array, required: true },
  label: { type: String, default: 'Bar chart' },
  color: { type: String, default: 'linear-gradient(180deg, #4fc3f7, #7e57c2)' },
  showValues: { type: Boolean, default: false }
})

const maxValue = computed(() => Math.max(1, ...props.items.map(item => item.value)))

// A non-zero value always gets a visible sliver
function heightOf({ value }) {
  return value === 0 ? '0%' : `${Math.max(3, (value / maxValue.value) * 100)}%`
}
</script>

<style scoped>
.chart {
  display: flex;
  align-items: stretch;
  gap: 6px;
  height: 190px;
}

.col {
  flex: 1 1 0;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.plot {
  position: relative;
  flex: 1;
  margin-top: 16px;
  border-bottom: 1px solid rgba(var(--v-border-color), 0.25);
}

.bar {
  position: absolute;
  left: 12%;
  right: 12%;
  bottom: 0;
  border-radius: 6px 6px 0 0;
  transition: height 0.6s ease, opacity 0.15s;
}

.col:hover .bar {
  opacity: 0.8;
}

.val {
  position: absolute;
  left: 0;
  right: 0;
  margin-bottom: 3px;
  text-align: center;
  font-size: 0.68rem;
  font-variant-numeric: tabular-nums;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.lbl {
  text-align: center;
  font-size: 0.68rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

@media (max-width: 599px) {
  .chart { gap: 3px; }
  .lbl { font-size: 0.6rem; }
}
</style>
