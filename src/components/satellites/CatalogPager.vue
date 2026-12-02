<template>
  <div class="pager">
    <div class="pager-info">
      {{
        t('catalog.range', {
          start: formatCount(rangeStart),
          end: formatCount(rangeEnd),
          total: formatCount(total)
        })
      }}
    </div>
    <v-pagination
      v-model="page"
      :length="pageCount"
      :total-visible="mdAndUp ? 7 : 3"
      density="comfortable"
      rounded="lg"
      active-color="primary"
    />
    <div class="pager-size">
      <span class="pager-label">{{ t('catalog.rowsPerPage') }}</span>
      <v-select
        v-model="pageSize"
        :items="PAGE_SIZES"
        density="compact"
        variant="outlined"
        hide-details
        class="size-select"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useDisplay } from 'vuetify'
import { useI18n } from 'vue-i18n'
import { formatCount } from '@/utils/format'

const PAGE_SIZES = [25, 50, 100]

const props = defineProps({
  // Number of rows across all pages
  total: { type: Number, required: true }
})

const page = defineModel('page', { type: Number, default: 1 })
const pageSize = defineModel('pageSize', { type: Number, default: 50 })

const { mdAndUp } = useDisplay()
const { t } = useI18n()

const pageCount = computed(() => Math.max(1, Math.ceil(props.total / pageSize.value)))
const rangeStart = computed(() => (props.total ? (page.value - 1) * pageSize.value + 1 : 0))
const rangeEnd = computed(() => Math.min(page.value * pageSize.value, props.total))
</script>

<style scoped>
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 16px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

.pager-info,
.pager-label {
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.pager-size {
  display: flex;
  align-items: center;
  gap: 8px;
}

.size-select {
  width: 90px;
}
</style>
