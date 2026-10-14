<template>
  <div class="sat-tooltip" :style="placement" role="tooltip">
    <div class="tip-head">
      <span class="badge" :style="badgeStyle">{{ orbitClass ?? '?' }}</span>
      <div class="tip-title">
        <div class="tip-name">{{ satellite.name }}</div>
        <div class="tip-sub">NORAD {{ satellite.id }}<template v-if="details.designator"> · {{ details.designator }}</template></div>
      </div>
    </div>

    <dl class="tip-grid">
      <div v-for="row in rows" :key="row.label">
        <dt>{{ row.label }}</dt>
        <dd>{{ row.value }}</dd>
      </div>
    </dl>

    <div class="tip-hint">{{ isSelected ? 'Selected' : 'Click to select' }}</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import * as satelliteJs from 'satellite.js'
import { ORBIT_CLASSES, classifyOrbit, orbitElements, tleDetails } from '@/services/stats'
import { sampleAt } from '@/composables/useLiveSatellite'
import { useSettings } from '@/composables/useSettings'
import { formatDistance } from '@/utils/format'

const props = defineProps({
  satellite: { type: Object, required: true }, // { id, name, tleLine1, tleLine2 }
  // Cursor position and the size of the area it is in, in pixels
  x: { type: Number, required: true },
  y: { type: Number, required: true },
  width: { type: Number, required: true },
  height: { type: Number, required: true },
  isSelected: { type: Boolean, default: false }
})

const CURSOR_GAP_PX = 16
const TOOLTIP_WIDTH_PX = 260
const TOOLTIP_HEIGHT_PX = 230
const UPDATE_INTERVAL_MS = 1000
const METERS_PER_KM = 1000
const KM_S_TO_KM_H = 3600
const DASH = '—'

const { settings } = useSettings()

// Recompute the live values every second while the tooltip is open
const now = ref(Date.now())
let timer = null
onMounted(() => { timer = setInterval(() => { now.value = Date.now() }, UPDATE_INTERVAL_MS) })
onBeforeUnmount(() => clearInterval(timer))

const satrec = computed(() => satelliteJs.twoline2satrec(props.satellite.tleLine1, props.satellite.tleLine2))
const live = computed(() => sampleAt(satrec.value, new Date(now.value)))
const elements = computed(() => orbitElements(props.satellite.tleLine2))
const details = computed(() => tleDetails(props.satellite.tleLine1))
const orbitClass = computed(() => (elements.value ? classifyOrbit(elements.value) : null))

const badgeStyle = computed(() => {
  const color = ORBIT_CLASSES.find(cls => cls.key === orbitClass.value)?.color ?? '#9e9e9e'
  return { color, backgroundColor: `color-mix(in srgb, ${color} 22%, transparent)` }
})

function ageLabel(days) {
  if (days === null) return DASH
  return days < 1 ? `${Math.round(days * 24)} h` : `${Math.round(days)} d`
}

const rows = computed(() => {
  const position = live.value
  const e = elements.value
  return [
    { label: 'Altitude', value: position ? formatDistance(position.altKm * METERS_PER_KM, settings.distanceUnit) : DASH },
    {
      label: 'Speed',
      value: position
        ? `${(position.speedKmS * KM_S_TO_KM_H).toLocaleString(undefined, { maximumFractionDigits: 0 })} km/h`
        : DASH
    },
    { label: 'Period', value: e ? `${e.periodMin.toFixed(1)} min` : DASH },
    { label: 'Inclination', value: e ? `${e.inclination.toFixed(1)}°` : DASH },
    {
      label: 'Perigee / apogee',
      value: e ? `${Math.round(e.perigeeKm).toLocaleString()} / ${Math.round(e.apogeeKm).toLocaleString()} km` : DASH
    },
    { label: 'TLE age', value: ageLabel(details.value.ageDays) }
  ]
})

// Sit beside the cursor, flipping to the other side near the right or bottom edge
const placement = computed(() => {
  const isRight = props.x + CURSOR_GAP_PX + TOOLTIP_WIDTH_PX > props.width
  const isBelow = props.y + CURSOR_GAP_PX + TOOLTIP_HEIGHT_PX > props.height
  return {
    left: `${isRight ? props.x - CURSOR_GAP_PX - TOOLTIP_WIDTH_PX : props.x + CURSOR_GAP_PX}px`,
    top: `${isBelow ? Math.max(8, props.y - CURSOR_GAP_PX - TOOLTIP_HEIGHT_PX) : props.y + CURSOR_GAP_PX}px`,
    width: `${TOOLTIP_WIDTH_PX}px`
  }
})
</script>

<style scoped>
.sat-tooltip {
  position: absolute;
  z-index: 5;
  padding: 12px 14px;
  border-radius: 14px;
  background: rgba(var(--v-theme-surface), 0.9);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 1px solid rgba(var(--v-border-color), 0.2);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  color: rgb(var(--v-theme-on-surface));
  pointer-events: none; /* never steal the mouse from the globe */
}

.tip-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.badge {
  display: grid;
  place-items: center;
  flex: none;
  width: 38px;
  height: 30px;
  border-radius: 9px;
  font-size: 0.7rem;
  font-weight: 700;
}

.tip-title {
  min-width: 0;
}

.tip-name {
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.tip-sub,
.tip-hint,
.tip-grid dt {
  font-size: 0.72rem;
  color: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity));
}

.tip-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px 12px;
  margin: 0;
}

.tip-grid dd {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.tip-hint {
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}
</style>
