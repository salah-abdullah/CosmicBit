<template>
  <v-card variant="flat" border rounded="xl" class="panel">
    <div class="panel-head">
      <div class="panel-heading">
        <h2 class="panel-title">
          <span v-if="live" class="live-dot" />
          <slot name="title">{{ title }}</slot>
        </h2>
        <p v-if="subtitle" class="panel-sub">{{ subtitle }}</p>
      </div>
      <div v-if="$slots.actions" class="panel-actions">
        <slot name="actions" />
      </div>
    </div>
    <slot />
  </v-card>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    // Pulsing green dot before the title for live data
    live?: boolean
  }>(),
  { title: '', subtitle: '', live: false }
)

defineSlots<{
  default?(): unknown
  // Replaces `title`
  title?(): unknown
  actions?(): unknown
}>()
</script>

<style scoped>
.panel {
  padding: 16px 20px 20px;
  height: 100%;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.panel-heading {
  min-width: 0;
}

.panel-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.1rem;
  font-weight: 600;
}

.panel-sub {
  font-size: 0.85rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.panel-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.live-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #00e676;
  box-shadow: 0 0 0 0 rgba(0, 230, 118, 0.6);
  animation: live 2s infinite;
  flex: none;
}

@keyframes live {
  70% {
    box-shadow: 0 0 0 10px rgba(0, 230, 118, 0);
  }
  100% {
    box-shadow: 0 0 0 0 rgba(0, 230, 118, 0);
  }
}
</style>
