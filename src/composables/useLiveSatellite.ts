import {
  computed,
  ref,
  shallowRef,
  toValue,
  watch,
  onMounted,
  onScopeDispose,
  type MaybeRefOrGetter
} from 'vue'
import * as satellite from 'satellite.js'
import { ORBIT_PASSES, currentOrbitSpan } from '@/services/orbitPaths'
import type { SatRec, Satellite, TrackSample } from '@/types'
import { sweepTrack } from '@/services/groundTrack'

const UPDATE_INTERVAL_MS = 1000
const TRACK_SAMPLES_PER_ORBIT = 120
// A low orbit sweeps from map edge to map edge in about 1.07 orbits, so ±2.5 orbits around now
// hold the previous, current and next sweep. Longer sweeps (GPS, GEO) use node-to-node orbits.
const SWEEP_WINDOW_ORBITS = 2.5
const MAX_SWEEP_ORBITS = 1.5
// Fallback: the previous, current and next orbit, node to node
const NODE_TRACK_FROM = ORBIT_PASSES[0]!.from
const NODE_TRACK_TO = ORBIT_PASSES.at(-1)!.to

// [lat, lon, t] samples from `fromOrbits` to `toOrbits` periods after `startMs`
function sampleTrack(
  satrec: SatRec,
  startMs: number,
  periodMs: number,
  fromOrbits: number,
  toOrbits: number
): TrackSample[] {
  const points: TrackSample[] = []
  for (let i = fromOrbits * TRACK_SAMPLES_PER_ORBIT; i <= toOrbits * TRACK_SAMPLES_PER_ORBIT; i++) {
    const t = i / TRACK_SAMPLES_PER_ORBIT
    const sample = sampleAt(satrec, new Date(startMs + t * periodMs))
    if (sample) points.push([sample.lat, sample.lon, t])
  }
  return points
}

function normalizeLongitude(degrees: number) {
  return ((((degrees + 180) % 360) + 360) % 360) - 180
}

export interface LiveSample {
  lat: number
  lon: number
  altKm: number
  speedKmS: number
}

export function sampleAt(satrec: SatRec, date: Date): LiveSample | null {
  // null for decayed or malformed element sets
  const result = satellite.propagate(satrec, date)
  const position = result?.position
  const velocity = result?.velocity
  if (!position || !velocity) return null

  const geodetic = satellite.eciToGeodetic(position, satellite.gstime(date))
  const lat = satellite.degreesLat(geodetic.latitude)
  const lon = normalizeLongitude(satellite.degreesLong(geodetic.longitude))
  const speedKmS = Math.hypot(velocity.x, velocity.y, velocity.z)
  if (![lat, lon, geodetic.height, speedKmS].every(Number.isFinite)) return null

  return { lat, lon, altKm: geodetic.height, speedKmS }
}

// Live position (updated every second) and a three-orbit ground track for one satellite.
// For the flat map each orbit runs from one map edge (the antimeridian) to the other, so it is
// one unbroken line; slow tracks that take longer than MAX_SWEEP_ORBITS use node-to-node orbits.
// Track points are [lat, lon, t] with t from -1 to 2: t < 0 is the previous orbit, 0 … 1 the
// current one, t > 1 the next one.
// `target` is a value, ref or getter of `{ tleLine1, tleLine2 }` or a falsy value.
// `live` and `track` are read-only views.
export function useLiveSatellite(
  target: MaybeRefOrGetter<Pick<Satellite, 'tleLine1' | 'tleLine2'> | null | undefined>
) {
  const live = ref<LiveSample | null>(null)
  const track = shallowRef<TrackSample[]>([])
  let satrec: SatRec | null = null
  let trackEndMs: number | null = null // when the current orbit ends and the track must be rebuilt
  let timer: ReturnType<typeof setInterval> | undefined

  function refresh() {
    live.value = satrec ? sampleAt(satrec, new Date()) : null
  }

  function buildTrack() {
    const nowMs = Date.now()
    const record = satrec
    const span = record ? currentOrbitSpan(record, nowMs) : null
    if (!record || !span) {
      track.value = []
      trackEndMs = null
      return
    }
    const samples = sampleTrack(record, nowMs, span.periodMs, -SWEEP_WINDOW_ORBITS, SWEEP_WINDOW_ORBITS)
    const sweeps = sweepTrack(samples, MAX_SWEEP_ORBITS)
    if (sweeps) {
      track.value = sweeps.track
      trackEndMs = nowMs + sweeps.endOrbits * span.periodMs
      return
    }
    track.value = sampleTrack(record, span.startMs, span.periodMs, NODE_TRACK_FROM, NODE_TRACK_TO)
    trackEndMs = span.endMs
  }

  watch(
    () => toValue(target),
    sat => {
      satrec = sat ? satellite.twoline2satrec(sat.tleLine1, sat.tleLine2) : null
      refresh()
      buildTrack()
    },
    { immediate: true }
  )

  onMounted(() => {
    timer = setInterval(() => {
      refresh()
      // The current orbit has ended: it becomes the previous one
      if (trackEndMs !== null && Date.now() >= trackEndMs) buildTrack()
    }, UPDATE_INTERVAL_MS)
  })

  onScopeDispose(() => clearInterval(timer))

  return { live: computed(() => live.value), track: computed(() => track.value) }
}
