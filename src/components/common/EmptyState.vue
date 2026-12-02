<template>
  <div class="empty-state">
    <v-progress-circular v-if="loading" indeterminate color="primary" />
    <v-icon v-else :icon="icon" size="48" />
    <p>{{ text }}</p>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineProps({
  text: { type: String, required: true },
  icon: { type: String, default: 'mdi-satellite-uplink' },
  // Show a spinner instead of the icon
  loading: { type: Boolean, default: false }
})
</script>

<style scoped>
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 320px;
  text-align: center;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
