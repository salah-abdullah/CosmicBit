<template>
  <v-card variant="flat" border rounded="xl" class="stat-card">
    <div class="stat-icon" :style="{ color }">
      <v-icon :icon="icon" />
    </div>
    <div class="stat-body">
      <div class="stat-label">{{ label }}</div>
      <v-skeleton-loader v-if="loading" type="heading" class="stat-skeleton" />
      <div v-else class="stat-value">{{ value }}</div>
      <div v-if="hint && !loading" class="stat-hint">{{ hint }}</div>
    </div>
  </v-card>
</template>

<script setup lang="ts">
defineProps({
  icon: { type: String, required: true },
  label: { type: String, required: true },
  value: { type: String, default: '—' },
  hint: { type: String, default: '' },
  color: { type: String, default: 'rgb(var(--v-theme-primary))' },
  loading: { type: Boolean, default: false }
})
</script>

<style scoped>
.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
  height: 100%;
}

.stat-icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  flex: none;
  /* tint follows the icon color (set inline) */
  background: color-mix(in srgb, currentColor 16%, transparent);
}

.stat-body {
  min-width: 0;
}

.stat-label {
  font-size: 0.7rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.stat-value {
  font-size: 1.35rem;
  font-weight: 700;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.stat-hint {
  font-size: 0.8rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.stat-skeleton {
  background: transparent;
}
</style>
