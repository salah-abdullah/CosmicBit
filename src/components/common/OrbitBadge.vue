<template>
  <span class="orbit-badge" :class="size" :style="style">{{ orbit ?? '?' }}</span>
</template>

<script setup>
import { computed } from 'vue'
import { orbitColor } from '@/services/stats'

const props = defineProps({
  // 'LEO', 'MEO', 'GEO', 'HEO' or null when unknown
  orbit: { type: String, default: null },
  size: { type: String, default: 'medium', validator: value => ['small', 'medium', 'large'].includes(value) }
})

const style = computed(() => {
  const color = orbitColor(props.orbit)
  return { color, backgroundColor: `color-mix(in srgb, ${color} 16%, transparent)` }
})
</script>

<style scoped>
.orbit-badge {
  display: inline-grid;
  place-items: center;
  flex: none;
  font-weight: 700;
}

.small {
  width: 40px;
  height: 32px;
  border-radius: 9px;
  font-size: 0.7rem;
}

.medium {
  width: 44px;
  height: 36px;
  border-radius: 10px;
  font-size: 0.75rem;
}

.large {
  width: 52px;
  height: 52px;
  border-radius: 14px;
}
</style>
