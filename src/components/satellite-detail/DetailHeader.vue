<template>
  <header class="detail-header">
    <div class="title-block">
      <OrbitBadge :orbit="orbitClass" size="large" />
      <div class="min-w-0">
        <h1 class="detail-title">{{ satellite.name }}</h1>
        <div class="detail-meta">
          NORAD {{ satellite.id }}
          <template v-if="details.designator"> · {{ details.designator }}</template>
          <template v-if="orbitLabel"> · {{ orbitLabel }}</template>
        </div>
      </div>
    </div>
    <div class="actions">
      <v-btn
        :to="{ path: '/globe', query: { sat: satellite.id } }"
        color="primary"
        variant="flat"
        prepend-icon="mdi-earth"
      >
        Track in 3D
      </v-btn>
      <v-btn
        variant="tonal"
        :prepend-icon="isWatchedNow ? 'mdi-star' : 'mdi-star-outline'"
        :disabled="!isWatchedNow && isFull"
        @click="toggle(satellite.id)"
      >
        {{ isWatchedNow ? 'Watching' : 'Watch' }}
      </v-btn>
      <v-btn variant="tonal" icon aria-label="Copy link to this page" @click="emit('copy-link')">
        <v-icon icon="mdi-link-variant" />
        <v-tooltip activator="parent" location="bottom">Copy link</v-tooltip>
      </v-btn>
    </div>
  </header>
</template>

<script setup>
import { computed } from 'vue'
import OrbitBadge from '@/components/common/OrbitBadge.vue'
import { ORBIT_CLASSES, orbitClassOf, tleDetails } from '@/services/stats'
import { useWatchlist } from '@/composables/useWatchlist'

const props = defineProps({
  // { id, name, tleLine1, tleLine2 }
  satellite: { type: Object, required: true }
})

const emit = defineEmits(['copy-link'])

const { isFull, isWatched, toggle } = useWatchlist()

const details = computed(() => tleDetails(props.satellite.tleLine1))
const orbitClass = computed(() => orbitClassOf(props.satellite.tleLine2))
const orbitLabel = computed(() => {
  const label = ORBIT_CLASSES.find(cls => cls.key === orbitClass.value)?.label
  return label ? `${label} orbit` : ''
})
const isWatchedNow = computed(() => isWatched(props.satellite.id))
</script>

<style scoped>
.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.title-block {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}

.min-w-0 {
  min-width: 0;
}

.detail-title {
  font-size: clamp(1.4rem, 3vw, 1.9rem);
  font-weight: 700;
  line-height: 1.15;
  overflow-wrap: anywhere;
}

.detail-meta {
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}
</style>
