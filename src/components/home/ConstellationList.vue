<template>
  <ul class="bars">
    <li v-for="group in groups" :key="group.name">
      <button type="button" class="bar-row" @click="emit('select', group.name)">
        <span class="bar-name">{{ group.name }}</span>
        <span class="bar-track">
          <span class="bar-fill" :style="{ width: barWidth(group.count) }" />
        </span>
        <span class="bar-count">{{ formatCount(group.count) }}</span>
      </button>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { formatCount } from '@/utils/format'

// `groups`: largest first
const props = defineProps<{ groups: { name: string; count: number }[] }>()

const emit = defineEmits<{ select: [name: string] }>()

const maxCount = computed(() => props.groups[0]?.count ?? 1)

function barWidth(count: number) {
  return `${(count / maxCount.value) * 100}%`
}
</script>

<style scoped>
.bars {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 6px;
}

.bar-row {
  display: grid;
  grid-template-columns: 110px 1fr 56px;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 5px 10px;
  border-radius: 10px;
  text-align: left;
  color: inherit;
  cursor: pointer;
  transition: background 0.15s;
}

.bar-row:hover,
.bar-row:focus-visible {
  background: rgba(var(--v-theme-on-surface), 0.06);
}

.bar-name {
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bar-track {
  height: 8px;
  border-radius: 4px;
  background: rgba(var(--v-theme-on-surface), 0.08);
  overflow: hidden;
}

.bar-fill {
  display: block;
  height: 100%;
  border-radius: 4px;
  background: linear-gradient(90deg, #4fc3f7, #ba68c8);
  transition: width 0.6s ease;
}

.bar-count {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

@media (max-width: 599px) {
  .bar-row {
    grid-template-columns: 90px 1fr 48px;
  }
}
</style>
