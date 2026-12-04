<template>
  <div class="setting-row">
    <div class="setting-text">
      <div class="setting-title">{{ title }}</div>
      <div class="setting-desc">
        <slot name="description">{{ description }}</slot>
      </div>
    </div>
    <!-- The control; give wide ones (selects, sliders) class="setting-control" -->
    <slot />
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ title: string; description?: string }>(), { description: '' })

defineSlots<{
  // The control
  default?(): unknown
  // Replaces `description`
  description?(): unknown
}>()
</script>

<style scoped>
.setting-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.setting-row:last-child {
  border-bottom: none;
}

.setting-text {
  min-width: 0;
}

.setting-title {
  font-weight: 500;
}

.setting-desc {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

:slotted(.setting-control) {
  flex: 0 0 240px;
  max-width: 240px;
}

@media (max-width: 959px) {
  .setting-row {
    flex-wrap: wrap;
    gap: 8px 16px;
  }

  :slotted(.setting-control) {
    flex: 1 1 100%;
    max-width: none;
  }
}
</style>
