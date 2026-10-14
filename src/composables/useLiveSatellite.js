import { ref, shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'
import * as satellite from 'satellite.js'

const UPDATE_INTERVAL_MS = 1000
const TRACK_HALF_WINDOW_MIN = 45

function normalizeLongitude(degrees) {
  return ((((degrees + 180) % 360) + 360) % 360) - 180
}

function sampleAt(satrec, date) {
  const { position, velocity } = satellite.propagate(satrec, date)
  if (!position || !velocity) return null

  const geodetic = satellite.eciToGeodetic(position, satellite.gstime(date))
  const lat = satellite.degreesLat(geodetic.latitude)
  const lon = normalizeLongitude(satellite.degreesLong(geodetic.longitude))
  const speedKmS = Math.hypot(velocity.x, velocity.y, velocity.z)
  if (![lat, lon, geodetic.height, speedKmS].every(Number.isFinite)) return null

  return { lat, lon, altKm: geodetic.height, speedKmS }
}

// Live position (updated every second) and a ground track (+-45 min) for one satellite.
// `getSatellite` is a getter returning `{ tleLine1, tleLine2 }` or a falsy value.
export function useLiveSatellite(getSatellite) {
  const live = ref(null)
  const track = shallowRef([])
  let satrec = null
  let timer = null

  function refresh() {
    live.value = satrec ? sampleAt(satrec, new Date()) : null
  }

  function buildTrack() {
    if (!satrec) {
      track.value = []
      return
    }
    const now = Date.now()
    const points = []
    for (let m = -TRACK_HALF_WINDOW_MIN; m <= TRACK_HALF_WINDOW_MIN; m++) {
      const sample = sampleAt(satrec, new Date(now + m * 60000))
      if (sample) points.push([sample.lat, sample.lon])
    }
    track.value = points
  }

  watch(getSatellite, (sat) => {
    satrec = sat ? satellite.twoline2satrec(sat.tleLine1, sat.tleLine2) : null
    refresh()
    buildTrack()
  }, { immediate: true })

  onMounted(() => {
    timer = setInterval(refresh, UPDATE_INTERVAL_MS)
  })

  onBeforeUnmount(() => clearInterval(timer))

  return { live, track }
}
