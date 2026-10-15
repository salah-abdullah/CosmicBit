<template>
  <div class="track-map">
    <svg :viewBox="`0 ${VIEW_TOP} ${MAP_SIZE} ${VIEW_HEIGHT}`" role="img" :aria-label="t('mission.groundTrack', { name: label })">
      <image
        v-for="tile in TILES"
        :key="`${tile.x}-${tile.y}`"
        :href="tileUrl(tile)"
        :x="tile.x * 256"
        :y="tile.y * 256"
        width="256"
        height="256"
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
      <!-- One orbit, drawn as short pieces so each can fade: the ends dissolve instead of stopping -->
      <path
        v-for="(piece, index) in pieces"
        :key="`halo-${index}`"
        :d="piece.d"
        class="track-halo"
        :stroke-opacity="piece.opacity * HALO_OPACITY"
      />
      <path
        v-for="(piece, index) in pieces"
        :key="`line-${index}`"
        :d="piece.d"
        class="track-line"
        :stroke="piece.pass.color"
        :stroke-opacity="piece.opacity"
        :stroke-width="piece.pass.key === 'current' ? 2.8 : 2"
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
        <span class="legend-line" :style="{ background: pass.color }" />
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

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { subsolarPoint, terminatorLatitude } from '@/services/sun'

const props = defineProps({
  // [lat, lon, t] samples in degrees, t from -1 (past) through 0 (now) to 1 (future)
  track: { type: Array, default: () => [] },
  position: { type: Object, default: null },
  label: { type: String, default: 'satellite' },
  // Other watched satellites: [{ id, label, lat, lon }]; clicking one emits 'select'
  fleet: { type: Array, default: () => [] }
})

const emit = defineEmits(['select'])

const { t } = useI18n()

// Web Mercator world at zoom 1: 2x2 tiles of 256px, rendered into a 512px viewBox
const MAP_SIZE = 512
const MAX_MERCATOR_LAT = 85.0511
// Crop the poles: show latitudes within ±70° so the map is wide, not square
const VIEW_TOP = 115
const VIEW_HEIGHT = 282
const ANTIMERIDIAN_JUMP_DEG = 180
const HALO_OPACITY = 0.45
const PASS_EDGE = 0.5 // the current orbit runs from half an orbit ago to half an orbit ahead
const TRACK_END = 1.5 // the track spans ±1.5 orbits
const FADE_SPAN = 0.3 // orbits over which each outer end fades out
// The terminator moves a quarter of a degree per minute, so a slow refresh is plenty
const NIGHT_REFRESH_MS = 30000
const NIGHT_BLUR = 3
// The night polygon is drawn past the map edges so the blur does not fade out at the sides
const NIGHT_LON_FROM = -200
const NIGHT_LON_TO = 200
const NIGHT_LON_STEP = 4
// Same colors as the globe: grey previous orbit, yellow current, green next
const PASSES = [
  { key: 'past', labelKey: 'passes.previous', color: '#b0bec5', opacity: 0.85 },
  { key: 'current', labelKey: 'passes.current', color: '#ffd600', opacity: 1 },
  { key: 'next', labelKey: 'passes.next', color: '#69f0ae', opacity: 0.9 }
]
const TILES = [
  { x: 0, y: 0 }, { x: 1, y: 0 },
  { x: 0, y: 1 }, { x: 1, y: 1 }
]

function tileUrl({ x, y }) {
  return `https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/1/${y}/${x}`
}

function project(lat, lon) {
  const clamped = Math.max(-MAX_MERCATOR_LAT, Math.min(MAX_MERCATOR_LAT, lat))
  const rad = (clamped * Math.PI) / 180
  return {
    x: ((lon + 180) / 360) * MAP_SIZE,
    y: (0.5 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / (2 * Math.PI)) * MAP_SIZE
  }
}

// Latitude where the line between two samples crosses the antimeridian (lon 180 / -180)
function crossingLat([lat1, lon1], [lat2, lon2]) {
  const isEastbound = lon1 > 0 // leaves at +180 and re-enters at -180
  const lon2Unwrapped = isEastbound ? lon2 + 360 : lon2 - 360
  const t = ((isEastbound ? 180 : -180) - lon1) / (lon2Unwrapped - lon1)
  return lat1 + t * (lat2 - lat1)
}

function point({ x, y }, command) {
  return `${command}${x.toFixed(1)} ${y.toFixed(1)}`
}

// SVG path between two samples; a pair that wraps around the antimeridian becomes
// two strokes that each run to the map edge.
function piecePath(a, b) {
  if (Math.abs(b[1] - a[1]) <= ANTIMERIDIAN_JUMP_DEG) {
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

// Which orbit a time offset (in orbits from now) belongs to.
function passAt(t) {
  if (t < -PASS_EDGE) return PASSES[0]
  if (t > PASS_EDGE) return PASSES[2]
  return PASSES[1]
}

// Only the far ends of the previous and next orbit fade out, so the line dissolves
// instead of stopping; everything else is fully drawn.
function opacityAt(t) {
  const distanceFromEnd = TRACK_END - Math.abs(t)
  return Math.max(0, Math.min(1, distanceFromEnd / FADE_SPAN)) * passAt(t).opacity
}

// Track samples are [lat, lon, t] with t in orbits from now.
const pieces = computed(() => {
  const result = []
  for (let i = 1; i < props.track.length; i++) {
    const a = props.track[i - 1]
    const b = props.track[i]
    const t = (a[2] + b[2]) / 2
    result.push({ d: piecePath(a, b), opacity: opacityAt(t), pass: passAt(t) })
  }
  return result
})

const nowMs = ref(Date.now())
let nightTimer = null

onMounted(() => {
  nightTimer = setInterval(() => { nowMs.value = Date.now() }, NIGHT_REFRESH_MS)
})
onBeforeUnmount(() => clearInterval(nightTimer))

const subsolar = computed(() => subsolarPoint(new Date(nowMs.value)))
const sunDot = computed(() => project(subsolar.value.lat, subsolar.value.lon))

// The terminator from west to east, closed along the pole that is in darkness.
const nightPath = computed(() => {
  const sun = subsolar.value
  const darkPoleLat = sun.lat >= 0 ? -MAX_MERCATOR_LAT : MAX_MERCATOR_LAT
  const edge = []
  for (let lon = NIGHT_LON_FROM; lon <= NIGHT_LON_TO; lon += NIGHT_LON_STEP) {
    edge.push(project(terminatorLatitude(lon, sun), lon))
  }
  const poleY = project(darkPoleLat, 0).y
  const first = edge[0]
  const last = edge.at(-1)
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

const marker = computed(() =>
  props.position ? project(props.position.lat, props.position.lon) : null
)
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
  from { transform: scale(0.4); opacity: 1; }
  to { transform: scale(1.2); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .marker-pulse { animation: none; }
}
</style>
