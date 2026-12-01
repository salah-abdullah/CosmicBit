import { shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'
import * as satellite from 'satellite.js'
import { sampleAt } from '@/composables/useLiveSatellite'

const UPDATE_INTERVAL_MS = 1000

// Live positions (updated every second) for a small set of satellites.
// `getSatellites` is a getter returning `[{ id, tleLine1, tleLine2 }]`.
// `positions` is a Map of id -> { lat, lon, altKm, speedKmS }; ids that fail to propagate are left out.
export function useLiveFleet(getSatellites) {
  const positions = shallowRef(new Map())
  let satrecs = new Map()
  let timer = null

  function refresh() {
    const now = new Date()
    const next = new Map()
    for (const [id, satrec] of satrecs) {
      const sample = sampleAt(satrec, now)
      if (sample) next.set(id, sample)
    }
    positions.value = next
  }

  watch(
    getSatellites,
    list => {
      satrecs = new Map(list.map(sat => [sat.id, satellite.twoline2satrec(sat.tleLine1, sat.tleLine2)]))
      refresh()
    },
    { immediate: true }
  )

  onMounted(() => {
    timer = setInterval(refresh, UPDATE_INTERVAL_MS)
  })

  onBeforeUnmount(() => clearInterval(timer))

  return { positions }
}
