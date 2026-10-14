<template>
  <PanelCard title="Two-line elements">
    <template #actions>
      <v-btn size="small" variant="tonal" prepend-icon="mdi-content-copy" @click="emit('copy', rawTle)">
        Copy
      </v-btn>
    </template>

    <pre class="tle" aria-label="Raw TLE">{{ rawTle }}</pre>
    <v-chip
      size="small"
      variant="tonal"
      :color="isChecksumValid ? 'success' : 'warning'"
      :prepend-icon="isChecksumValid ? 'mdi-check-circle-outline' : 'mdi-alert-outline'"
      class="mt-3"
    >
      {{ isChecksumValid ? 'Checksums valid' : 'Checksum mismatch' }}
    </v-chip>
  </PanelCard>
</template>

<script setup>
import { computed } from 'vue'
import PanelCard from '@/components/common/PanelCard.vue'
import { parseTleElements } from '@/services/tleElements'

const props = defineProps({
  // { id, name, tleLine1, tleLine2 }
  satellite: { type: Object, required: true }
})

const emit = defineEmits(['copy'])

const rawTle = computed(() => `${props.satellite.name}\n${props.satellite.tleLine1}\n${props.satellite.tleLine2}`)
const isChecksumValid = computed(
  () => parseTleElements(props.satellite.tleLine1, props.satellite.tleLine2).isChecksumValid
)
</script>

<style scoped>
.tle {
  margin: 0;
  padding: 14px 16px;
  border-radius: 12px;
  background: #0b1020;
  color: #c8e6c9;
  font-family: ui-monospace, SFMono-Regular, Consolas, 'Liberation Mono', monospace;
  font-size: 0.8rem;
  line-height: 1.6;
  white-space: pre;
  overflow-x: auto;
}
</style>
