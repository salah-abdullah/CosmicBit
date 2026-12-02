import { shallowRef, watch, onMounted, onBeforeUnmount } from 'vue'
import * as satellite from 'satellite.js'
import type { Satellite, SatRec } from '@/types'
import { sampleAt, type LiveSample } from '@/composables/useLiveSatellite'

const UPDATE_INTERVAL_MS = 1000

// Live positions (updated every second) for a small set of satellites.
// `getSatellites` is a getter returning `[{ id, tleLine1, tleLine2 }]`.
// `positions` is a Map of id -> { lat, lon, altKm, speedKmS }; ids that fail to propagate are left out.
export function useLiveFleet(getSatellites: () => Pick<Satellite, 'id' | 'tleLine1' | 'tleLine2'>[]) {
  const positions = shallowRef(new Map<string, LiveSample>())
  let satrecs = new Map<string, SatRec>()
  let timer: ReturnType<typeof setInterval> | undefined

  function refresh() {
    const now = new Date()
    const next = new Map<string, LiveSample>()
    for (const [id, satrec] of satrecs) {
      const sample = sampleAt(satrec, now)
      if (sample) next.set(id, sample)
    }
    positions.value = next
  }

  watch(
    getSatellites,
    list => {
      satrecs = new Map(
        list.map(sat => [sat.id, satellite.twoline2satrec(sat.tleLine1, sat.tleLine2)] as const)
      )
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
