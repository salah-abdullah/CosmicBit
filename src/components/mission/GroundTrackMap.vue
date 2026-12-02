<template>
  <div class="track-map">
    <svg
      :viewBox="`0 ${VIEW_TOP} ${MAP_WIDTH} ${VIEW_HEIGHT}`"
      role="img"
      :aria-label="t('mission.groundTrack', { name: label })"
    >
      <image
        :href="MAP_IMAGE"
        x="0"
        y="0"
        :width="MAP_WIDTH"
        :height="MAP_HEIGHT"
        preserveAspectRatio="none"
      />
      <!-- Night side: everything beyond the terminator, softened with a blur -->
      <defs>
        <filter id="night-blur" x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur :stdDeviation="NIGHT_BLUR" />
        </filter>
      </defs>
      <path :d="nightPath" class="night" filter="url(#night-blur)" />
      <g v-if="sunDot" :transform="`translate(${sunDot.x} ${sunDot.y})`" class="sun">
        <title>{{ t('mission.sun') }}</title>
        <circle r="9" class="sun-glow" />
        <circle r="4.5" class="sun-core" />
      </g>
      <!-- The orbits, drawn as short pieces so each can fade: the ends dissolve instead of stopping.
           Previous and next are thin and dashed underneath; the current orbit is bold on top. -->
      <path
        v-for="(piece, index) in sidePieces"
        :key="`side-${index}`"
        :d="piece.d"
        class="track-line"
        :stroke="piece.pass.color"
        :stroke-opacity="piece.opacity"
        :stroke-width="SIDE_WIDTH"
      />
      <path
        v-for="(piece, index) in currentPieces"
        :key="`halo-${index}`"
        :d="piece.d"
        class="track-halo"
        :stroke-opacity="HALO_OPACITY"
      />
      <path
        v-for="(piece, index) in currentPieces"
        :key="`line-${index}`"
        :d="piece.d"
        class="track-line"
        :stroke="piece.pass.color"
        :stroke-width="CURRENT_WIDTH"
      />
      <g
        v-for="dot in fleetDots"
        :key="dot.id"
        class="fleet-dot"
        :transform="`translate(${dot.x} ${dot.y})`"
        @click="emit('select', dot.id)"
      >
        <title>{{ dot.label }}</title>
        <circle r="11" class="fleet-hit" />
        <circle r="4" class="fleet-core" />
      </g>
      <g v-if="marker" :transform="`translate(${marker.x} ${marker.y})`">
        <circle r="8" class="marker-pulse" />
        <circle r="3" class="marker-dot" />
      </g>
    </svg>

    <ul class="legend" :aria-label="t('mission.mapLegend')">
      <li v-for="pass in PASSES" :key="pass.key">
        <span
          class="legend-line"
          :class="{ dashed: pass.key !== 'current' }"
          :style="{ '--c': pass.color }"
        />
        {{ t(pass.labelKey) }}
      </li>
      <li>
        <span class="legend-dot" />
        {{ t('passes.now') }}
      </li>
      <li>
        <span class="legend-night" />
        {{ t('mission.night') }}
      </li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import type { TrackSample } from '@/types'
import { subsolarPoint, terminatorLatitude } from '@/services/sun'
import { crossesAntimeridian, crossingLat } from '@/services/groundTrack'

// `track`: [lat, lon, t] samples in degrees from useLiveSatellite(): t < 0 is the previous orbit,
// 0 … 1 the current one and t > 1 the next one.
// `fleet`: other watched satellites; clicking one emits 'select'
const props = withDefaults(
  defineProps<{
    track?: TrackSample[]
    position?: { lat: number; lon: number } | null
    label?: string
    fleet?: { id: string; label: string; lat: number; lon: number }[]
  }>(),
  { track: () => [], position: null, label: 'satellite', fleet: () => [] }
)

const emit = defineEmits<{ select: [id: string] }>()

const { t } = useI18n()

// Equirectangular world map (NASA Blue Marble, shipped in public/textures/), 512 × 256 units
const MAP_IMAGE = `${import.meta.env.BASE_URL}textures/earth-day-small.jpg`
const MAP_WIDTH = 512
const MAP_HEIGHT = 256
const MAX_LAT = 90
// Crop the poles: show latitudes within ±80°, enough for polar orbits up to ~98° inclination
const VIEW_MAX_LAT = 80
const VIEW_TOP = ((MAX_LAT - VIEW_MAX_LAT) / (2 * MAX_LAT)) * MAP_HEIGHT
const VIEW_HEIGHT = (VIEW_MAX_LAT / MAX_LAT) * MAP_HEIGHT
const MAP_EDGE_LON = 180
const HALO_OPACITY = 0.45
const CURRENT_WIDTH = 2.8
const SIDE_WIDTH = 1.4
const DASH_PIECES = 2 // track samples per dash and per gap of the previous and next orbit
// The terminator moves a quarter of a degree per minute, so a slow refresh is plenty
const NIGHT_REFRESH_MS = 30000
const NIGHT_BLUR = 3
// The night polygon is drawn past the map edges so the blur does not fade out at the sides
const NIGHT_LON_FROM = -200
const NIGHT_LON_TO = 200
const NIGHT_LON_STEP = 4
// Same colors as the globe: grey previous orbit, yellow current, green next
const PASSES = [
  { key: 'past', labelKey: 'passes.previous', color: '#b0bec5', opacity: 0.7 },
  { key: 'current', labelKey: 'passes.current', color: '#ffd600', opacity: 1 },
  { key: 'next', labelKey: 'passes.next', color: '#69f0ae', opacity: 0.8 }
]
function project(lat: number, lon: number) {
  const clamped = Math.max(-MAX_LAT, Math.min(MAX_LAT, lat))
  return {
    x: ((lon + 180) / 360) * MAP_WIDTH,
    y: ((MAX_LAT - clamped) / (2 * MAX_LAT)) * MAP_HEIGHT
  }
}

function point({ x, y }: { x: number; y: number }, command: string) {
  return `${command}${x.toFixed(1)} ${y.toFixed(1)}`
}

function isOnEdge(sample: TrackSample) {
  return Math.abs(sample[1]) === MAP_EDGE_LON
}

// SVG path between two samples; a pair that wraps around the antimeridian becomes
// two strokes that each run to the map edge.
function piecePath(a: TrackSample, b: TrackSample) {
  if (!crossesAntimeridian(a, b)) {
    return `${point(project(a[0], a[1]), 'M')} ${point(project(b[0], b[1]), 'L')}`
  }
  const edgeLat = crossingLat(a, b)
  const isEastbound = a[1] > 0
  return [
    point(project(a[0], a[1]), 'M'),
    point(project(edgeLat, isEastbound ? 180 : -180), 'L'),
    point(project(edgeLat, isEastbound ? -180 : 180), 'M'),
    point(project(b[0], b[1]), 'L')
  ].join(' ')
}

// Which orbit a track time belongs to.
function passAt(t: number) {
  if (t < 0) return PASSES[0]!
  if (t > 1) return PASSES[2]!
  return PASSES[1]!
}

// Track samples are [lat, lon, t] (see the track prop). Previous and next orbit pieces are
// dashed by leaving out every other run of DASH_PIECES. A jump from one map edge straight to
// the other is where one orbit hands over to the next, so nothing is drawn there.
const pieces = computed(() => {
  const result: { d: string; opacity: number; pass: (typeof PASSES)[number] }[] = []
  for (let i = 1; i < props.track.length; i++) {
    const a = props.track[i - 1]!
    const b = props.track[i]!
    if (isOnEdge(a) && isOnEdge(b)) continue
    const pass = passAt((a[2] + b[2]) / 2)
    const isGap = pass.key !== 'current' && Math.floor(i / DASH_PIECES) % 2 === 1
    if (!isGap) result.push({ d: piecePath(a, b), opacity: pass.opacity, pass })
  }
  return result
})
const sidePieces = computed(() => pieces.value.filter(piece => piece.pass.key !== 'current'))
const currentPieces = computed(() => pieces.value.filter(piece => piece.pass.key === 'current'))

const nowMs = ref(Date.now())
let nightTimer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  nightTimer = setInterval(() => {
    nowMs.value = Date.now()
  }, NIGHT_REFRESH_MS)
})
onBeforeUnmount(() => clearInterval(nightTimer))

const subsolar = computed(() => subsolarPoint(new Date(nowMs.value)))
const sunDot = computed(() => project(subsolar.value.lat, subsolar.value.lon))

// The terminator from west to east, closed along the pole that is in darkness.
const nightPath = computed(() => {
  const sun = subsolar.value
  const darkPoleLat = sun.lat >= 0 ? -MAX_LAT : MAX_LAT
  const edge: { x: number; y: number }[] = []
  for (let lon = NIGHT_LON_FROM; lon <= NIGHT_LON_TO; lon += NIGHT_LON_STEP) {
    edge.push(project(terminatorLatitude(lon, sun), lon))
  }
  const poleY = project(darkPoleLat, 0).y
  const first = edge[0]!
  const last = edge.at(-1)!
  return [
    ...edge.map((p, index) => point(p, index === 0 ? 'M' : 'L')),
    point({ x: last.x, y: poleY }, 'L'),
    point({ x: first.x, y: poleY }, 'L'),
    'Z'
  ].join(' ')
})

const fleetDots = computed(() =>
  props.fleet.map(({ id, label, lat, lon }) => ({ id, label, ...project(lat, lon) }))
)

const marker = computed(() => (props.position ? project(props.position.lat, props.position.lon) : null))
</script>

<style scoped>
.track-map {
  width: 100%;
  border-radius: 14px;
  overflow: hidden;
  background: #0b1020;
  line-height: 0;
}

svg {
  width: 100%;
  height: auto;
  display: block;
}

.night {
  fill: #050a1e;
  fill-opacity: 0.55;
}

.sun-glow {
  fill: rgba(255, 214, 0, 0.35);
}

.sun-core {
  fill: #ffd600;
  stroke: #fff;
  stroke-width: 1;
}

.track-halo,
.track-line {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.track-halo {
  stroke: #000;
  stroke-width: 5;
}

.track-map {
  position: relative;
}

.legend {
  position: absolute;
  left: 10px;
  bottom: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin: 0;
  padding: 6px 10px;
  list-style: none;
  border-radius: 10px;
  background: rgba(11, 16, 32, 0.72);
  color: #fff;
  font-size: 0.72rem;
  line-height: 1.4;
}

.legend li {
  display: flex;
  align-items: center;
  gap: 6px;
}

.legend-line {
  width: 16px;
  height: 3px;
  border-radius: 2px;
  background: var(--c);
}

.legend-line.dashed {
  height: 2px;
  background: repeating-linear-gradient(90deg, var(--c) 0 4px, transparent 4px 7px);
}

.legend-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #ff5252;
  border: 1.5px solid #fff;
}

.legend-night {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  background: #050a1e;
  border: 1px solid rgba(255, 255, 255, 0.5);
}

.fleet-dot {
  cursor: pointer;
}

.fleet-hit {
  fill: transparent;
}

.fleet-core {
  fill: #4fc3f7;
  stroke: #fff;
  stroke-width: 1.5;
  transition: r 0.15s;
}

.fleet-dot:hover .fleet-core {
  r: 6;
}

.marker-dot {
  fill: #ff5252;
  stroke: #fff;
  stroke-width: 1.5;
}

.marker-pulse {
  fill: rgba(255, 82, 82, 0.35);
  animation: pulse 2s ease-out infinite;
  /* scale around the circle's own centre, not the centre of the whole map */
  transform-box: fill-box;
  transform-origin: center;
}

@keyframes pulse {
  from {
    transform: scale(0.4);
    opacity: 1;
  }
  to {
    transform: scale(1.2);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .marker-pulse {
    animation: none;
  }
}
</style>
