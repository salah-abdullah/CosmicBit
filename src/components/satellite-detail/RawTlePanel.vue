<template>
  <PanelCard :title="t('detail.rawTle')">
    <template #actions>
      <v-btn size="small" variant="tonal" prepend-icon="mdi-content-copy" @click="emit('copy', rawTle)">
        {{ t('detail.copy') }}
      </v-btn>
    </template>

    <!-- Fixed-column code: always left to right, also in Arabic -->
    <pre class="tle" dir="ltr" :aria-label="t('detail.rawTleAria')">{{ rawTle }}</pre>
    <v-chip
      size="small"
      variant="tonal"
      :color="isChecksumValid ? 'success' : 'warning'"
      :prepend-icon="isChecksumValid ? 'mdi-check-circle-outline' : 'mdi-alert-outline'"
      class="mt-3"
    >
      {{ isChecksumValid ? t('detail.checksumValid') : t('detail.checksumMismatch') }}
    </v-chip>
  </PanelCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import PanelCard from '@/components/common/PanelCard.vue'
import { parseTleElements } from '@/services/tleElements'

const props = defineProps({
  // { id, name, tleLine1, tleLine2 }
  satellite: { type: Object, required: true }
})

const emit = defineEmits(['copy'])

const { t } = useI18n()

const rawTle = computed(
  () => `${props.satellite.name}\n${props.satellite.tleLine1}\n${props.satellite.tleLine2}`
)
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
