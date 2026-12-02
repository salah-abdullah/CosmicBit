<template>
  <dl class="facts">
    <div v-for="item in items" :key="item.label" class="fact">
      <dt>
        {{ item.label }}
        <v-tooltip v-if="item.hint" activator="parent" location="top" max-width="260">
          {{ item.hint }}
        </v-tooltip>
      </dt>
      <dd>{{ item.value }}</dd>
    </div>
  </dl>
</template>

<script setup lang="ts">
defineProps<{
  items: { label: string; value: string | number; hint?: string }[]
}>()
</script>

<style scoped>
.facts {
  margin: 0;
}

.fact {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.fact:last-child {
  border-bottom: none;
}

.fact dt {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  cursor: default;
}

.fact dd {
  margin: 0;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: right;
}
</style>
