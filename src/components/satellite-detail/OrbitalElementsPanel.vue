<template>
  <PanelCard title="Orbital elements" subtitle="Decoded from the two-line element set">
    <div class="element-groups">
      <section v-for="group in groups" :key="group.title">
        <h3 class="group-title">{{ group.title }}</h3>
        <FactList :items="group.rows" />
      </section>
    </div>
  </PanelCard>
</template>

<script setup>
import { computed } from 'vue'
import PanelCard from '@/components/common/PanelCard.vue'
import FactList from '@/components/common/FactList.vue'
import { tleDetails } from '@/services/stats'
import { parseTleElements } from '@/services/tleElements'
import { useSettings } from '@/composables/useSettings'
import { DASH, formatDistanceKm, formatFixed as fixed } from '@/utils/format'

const HOURS_PER_DAY = 24

const props = defineProps({
  // { id, name, tleLine1, tleLine2 }
  satellite: { type: Object, required: true }
})

const { settings } = useSettings()

const elements = computed(() => parseTleElements(props.satellite.tleLine1, props.satellite.tleLine2))
const details = computed(() => tleDetails(props.satellite.tleLine1))

const km = value => formatDistanceKm(value, settings.distanceUnit)
const scientific = value => (value === null ? DASH : value.toExponential(4))

function ageLabel(days) {
  if (days === null || days === undefined) return DASH
  return days < 1 ? `${Math.round(days * HOURS_PER_DAY)} hours old` : `${Math.round(days)} days old`
}

function formatEpoch(epochMs) {
  return epochMs ? new Date(epochMs).toISOString().replace('T', ' ').slice(0, 19) : DASH
}

const groups = computed(() => {
  const e = elements.value
  const d = details.value
  return [
    {
      title: 'Orbit shape',
      rows: [
        { label: 'Perigee', value: km(e.perigeeKm), hint: 'Lowest point of the orbit above the surface' },
        { label: 'Apogee', value: km(e.apogeeKm), hint: 'Highest point of the orbit above the surface' },
        { label: 'Semi-major axis', value: km(e.semiMajorAxisKm), hint: 'Half the longest diameter of the orbit ellipse, from Earth\'s centre' },
        { label: 'Eccentricity', value: fixed(e.eccentricity, 7), hint: '0 is a perfect circle; closer to 1 is more stretched' }
      ]
    },
    {
      title: 'Orientation',
      rows: [
        { label: 'Inclination', value: fixed(e.inclination, 4, '°'), hint: 'Tilt of the orbit relative to the equator' },
        { label: 'RAAN', value: fixed(e.raan, 4, '°'), hint: 'Right ascension of the ascending node: where the orbit crosses the equator going north' },
        { label: 'Arg. of perigee', value: fixed(e.argOfPerigee, 4, '°'), hint: 'Angle from the ascending node to the lowest point' },
        { label: 'Mean anomaly', value: fixed(e.meanAnomaly, 4, '°'), hint: 'Where the satellite was along its orbit at the epoch' }
      ]
    },
    {
      title: 'Motion',
      rows: [
        { label: 'Period', value: fixed(e.periodMin, 2, ' min') },
        { label: 'Mean motion', value: fixed(e.meanMotion, 8, ' rev/day') },
        { label: 'Mean motion dot', value: scientific(e.meanMotionDot), hint: 'Rate of change of mean motion (rev/day²) / 2' },
        { label: 'B* drag term', value: scientific(e.bstar), hint: 'How strongly atmospheric drag slows the satellite' }
      ]
    },
    {
      title: 'Element set',
      rows: [
        { label: 'Epoch (UTC)', value: formatEpoch(d.epochMs) },
        { label: 'Data age', value: ageLabel(d.ageDays) },
        { label: 'Revolution no.', value: e.revolutionNumber?.toLocaleString() ?? DASH, hint: 'Orbits completed at the epoch (wraps at 100,000)' },
        { label: 'Element set no.', value: e.elementSet ?? DASH },
        { label: 'Classification', value: e.classification ?? DASH }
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
