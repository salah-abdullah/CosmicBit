<template>
  <span class="orbit-badge" :class="size" :style="style">{{ orbit ?? '?' }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { orbitColor } from '@/services/stats'

// `orbit` is 'LEO', 'MEO', 'GEO', 'HEO' or null when unknown
const props = withDefaults(defineProps<{ orbit?: string | null; size?: 'small' | 'medium' | 'large' }>(), {
  orbit: null,
  size: 'medium'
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
