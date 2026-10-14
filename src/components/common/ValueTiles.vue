<template>
  <div class="tiles" :style="gridStyle">
    <div v-for="item in items" :key="item.label" class="tile">
      <div class="tile-label">{{ item.label }}</div>
      <div class="tile-value">{{ item.value }}</div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const MIN_TILE_WIDTH_PX = 120

const props = defineProps({
  // [{ label, value }]
  items: { type: Array, required: true },
  // Fixed number of columns; by default as many as fit
  columns: { type: Number, default: null }
})

const gridStyle = computed(() => ({
  gridTemplateColumns: props.columns
    ? `repeat(${props.columns}, 1fr)`
    : `repeat(auto-fit, minmax(${MIN_TILE_WIDTH_PX}px, 1fr))`
}))
</script>

<style scoped>
.tiles {
  display: grid;
  gap: 8px;
}

.tile {
  padding: 8px 12px;
  border-radius: 10px;
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.tile-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.tile-value {
  font-size: 1rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
</style>
