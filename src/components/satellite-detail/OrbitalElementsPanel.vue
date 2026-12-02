<template>
  <PanelCard :title="t('detail.elements')" :subtitle="t('detail.elementsSub')">
    <div class="element-groups">
      <section v-for="group in groups" :key="group.title">
        <h3 class="group-title">{{ group.title }}</h3>
        <FactList :items="group.rows" />
      </section>
    </div>
  </PanelCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Satellite } from '@/types'
import PanelCard from '@/components/common/PanelCard.vue'
import FactList from '@/components/common/FactList.vue'
import { tleDetails } from '@/services/stats'
import { parseTleElements } from '@/services/tleElements'
import { useSettings } from '@/composables/useSettings'
import { DASH, formatDistanceKm, formatFixed as fixed } from '@/utils/format'

const HOURS_PER_DAY = 24

const props = defineProps<{ satellite: Satellite }>()

const { t } = useI18n()
const { settings } = useSettings()

const elements = computed(() => parseTleElements(props.satellite.tleLine1, props.satellite.tleLine2))
const details = computed(() => tleDetails(props.satellite.tleLine1))

const km = (value: number | null) => formatDistanceKm(value, settings.distanceUnit)
const scientific = (value: number | null) => (value === null ? DASH : value.toExponential(4))

function ageLabel(days: number | null | undefined) {
  if (days === null || days === undefined) return DASH
  if (days < 1) {
    const hours = Math.round(days * HOURS_PER_DAY)
    return t('detail.hoursOld', { n: hours }, hours)
  }
  const wholeDays = Math.round(days)
  return t('detail.daysOld', { n: wholeDays }, wholeDays)
}

function formatEpoch(epochMs: number | null) {
  return epochMs ? new Date(epochMs).toISOString().replace('T', ' ').slice(0, 19) : DASH
}

// One row: label and optional hint come from `detail.rows.<key>` / `detail.rows.<key>Hint`
function row(key: string, value: string | number, hasHint = false) {
  return { label: t(`detail.rows.${key}`), value, hint: hasHint ? t(`detail.rows.${key}Hint`) : '' }
}

const groups = computed(() => {
  const e = elements.value
  const d = details.value
  return [
    {
      title: t('detail.groups.shape'),
      rows: [
        row('perigee', km(e.perigeeKm), true),
        row('apogee', km(e.apogeeKm), true),
        row('semiMajorAxis', km(e.semiMajorAxisKm), true),
        row('eccentricity', fixed(e.eccentricity, 7), true)
      ]
    },
    {
      title: t('detail.groups.orientation'),
      rows: [
        row('inclination', fixed(e.inclination, 4, '°'), true),
        row('raan', fixed(e.raan, 4, '°'), true),
        row('argOfPerigee', fixed(e.argOfPerigee, 4, '°'), true),
        row('meanAnomaly', fixed(e.meanAnomaly, 4, '°'), true)
      ]
    },
    {
      title: t('detail.groups.motion'),
      rows: [
        row('period', fixed(e.periodMin, 2, ' min')),
        row('meanMotion', fixed(e.meanMotion, 8, ` ${t('detail.revPerDay')}`)),
        row('meanMotionDot', scientific(e.meanMotionDot), true),
        row('bstar', scientific(e.bstar), true)
      ]
    },
    {
      title: t('detail.groups.elementSet'),
      rows: [
        row('epoch', formatEpoch(d.epochMs)),
        row('dataAge', ageLabel(d.ageDays)),
        row('revolution', fixed(e.revolutionNumber, 0), true),
        row('elementSet', e.elementSet ?? DASH),
        row('classification', e.classification ?? DASH)
      ]
    }
  ]
})
</script>

<style scoped>
.element-groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 8px 32px;
}

.group-title {
  margin: 8px 0 2px;
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}
</style>
