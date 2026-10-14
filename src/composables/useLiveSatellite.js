import { ref, shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'
import * as satellite from 'satellite.js'
import { orbitPeriodMinutes } from '@/services/stats'

const UPDATE_INTERVAL_MS = 1000
// The ground track covers the previous, current and next orbit: from 1.5 orbits ago to 1.5 ahead
const TRACK_HALF_SPAN_ORBITS = 1.5
const TRACK_SAMPLES_PER_ORBIT = 120
const MS_PER_MINUTE = 60000
const TRACK_REBUILD_TICKS = 15 // seconds between track rebuilds

function normalizeLongitude(degrees) {
  return ((((degrees + 180) % 360) + 360) % 360) - 180
}

export function sampleAt(satrec, date) {
  // null for decayed or malformed element sets
  const { position, velocity } = satellite.propagate(satrec, date) ?? {}
  if (!position || !velocity) return null

  const geodetic = satellite.eciToGeodetic(position, satellite.gstime(date))
  const lat = satellite.degreesLat(geodetic.latitude)
  const lon = normalizeLongitude(satellite.degreesLong(geodetic.longitude))
  const speedKmS = Math.hypot(velocity.x, velocity.y, velocity.z)
  if (![lat, lon, geodetic.height, speedKmS].every(Number.isFinite)) return null

  return { lat, lon, altKm: geodetic.height, speedKmS }
}

// Live position (updated every second) and a three-orbit ground track for one satellite.
// Track points are [lat, lon, t], where t is time from now in orbits (-1.5 … 1.5):
// t < -0.5 is the previous orbit, -0.5 … 0.5 the current one, t > 0.5 the next one.
// `getSatellite` is a getter returning `{ tleLine1, tleLine2 }` or a falsy value.
export function useLiveSatellite(getSatellite) {
  const live = ref(null)
  const track = shallowRef([])
  let satrec = null
  let timer = null
  let ticks = 0

  function refresh() {
    live.value = satrec ? sampleAt(satrec, new Date()) : null
  }

  function buildTrack() {
    const periodMin = orbitPeriodMinutes(satrec)
    if (!periodMin) {
      track.value = []
      return
    }
    const now = Date.now()
    const half = TRACK_HALF_SPAN_ORBITS * TRACK_SAMPLES_PER_ORBIT
    const points = []
    for (let i = -half; i <= half; i++) {
      const t = i / TRACK_SAMPLES_PER_ORBIT
      const sample = sampleAt(satrec, new Date(now + t * periodMin * MS_PER_MINUTE))
      if (sample) points.push([sample.lat, sample.lon, t])
    }
    track.value = points
  }

  watch(getSatellite, (sat) => {
    satrec = sat ? satellite.twoline2satrec(sat.tleLine1, sat.tleLine2) : null
    refresh()
    buildTrack()
  }, { immediate: true })

  onMounted(() => {
    timer = setInterval(() => {
      refresh()
      // Re-centre the track on the moving satellite every so often
      ticks = (ticks + 1) % TRACK_REBUILD_TICKS
      if (ticks === 0) buildTrack()
    }, UPDATE_INTERVAL_MS)
  })

  onBeforeUnmount(() => clearInterval(timer))

  return { live, track }
}
