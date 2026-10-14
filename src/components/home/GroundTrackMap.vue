<template>
  <div class="track-map">
    <svg viewBox="0 0 512 512" role="img" :aria-label="`Ground track of ${label}`">
      <image
        v-for="tile in TILES"
        :key="`${tile.x}-${tile.y}`"
        :href="tileUrl(tile)"
        :x="tile.x * 256"
        :y="tile.y * 256"
        width="256"
        height="256"
      />
      <path
        v-for="(segment, index) in segments"
        :key="index"
        :d="segment"
        class="track-line"
      />
      <g v-if="marker" :transform="`translate(${marker.x} ${marker.y})`">
        <circle r="14" class="marker-pulse" />
        <circle r="5" class="marker-dot" />
      </g>
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  // [lat, lon] pairs in degrees
  track: { type: Array, default: () => [] },
  position: { type: Object, default: null },
  label: { type: String, default: 'satellite' }
})

// Web Mercator world at zoom 1: 2x2 tiles of 256px, rendered into a 512px viewBox
const MAP_SIZE = 512
const MAX_MERCATOR_LAT = 85.0511
const ANTIMERIDIAN_JUMP_DEG = 180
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

// Split the polyline wherever it wraps around the antimeridian
const segments = computed(() => {
  const result = []
  let current = []
  let previousLon = null

  for (const [lat, lon] of props.track) {
    if (previousLon !== null && Math.abs(lon - previousLon) > ANTIMERIDIAN_JUMP_DEG) {
      if (current.length > 1) result.push(current)
      current = []
    }
    current.push(project(lat, lon))
    previousLon = lon
  }
  if (current.length > 1) result.push(current)

  return result.map(points =>
    points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  )
})

const marker = computed(() =>
  props.position ? project(props.position.lat, props.position.lon) : null
)
</script>

<style scoped>
.track-map {
  width: 100%;
  border-radius: 16px;
  overflow: hidden;
  background: #0b1020;
  line-height: 0;
}

svg {
  width: 100%;
  height: auto;
  display: block;
}

.track-line {
  fill: none;
  stroke: #ffd600;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-dasharray: 2 5;
}

.marker-dot {
  fill: #ff5252;
  stroke: #fff;
  stroke-width: 2;
}

.marker-pulse {
  fill: rgba(255, 82, 82, 0.35);
  animation: pulse 2s ease-out infinite;
  transform-origin: center;
}

@keyframes pulse {
  from { transform: scale(0.4); opacity: 1; }
  to { transform: scale(1.4); opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
  .marker-pulse { animation: none; }
}
</style>
