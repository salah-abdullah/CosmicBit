import { computed, shallowRef, toValue, watch, onMounted, onScopeDispose, type MaybeRefOrGetter } from 'vue'
import * as satellite from 'satellite.js'
import type { Satellite, SatRec } from '@/types'
import { sampleAt, type LiveSample } from '@/composables/useLiveSatellite'

const UPDATE_INTERVAL_MS = 1000

// Live positions (updated every second) for a small set of satellites.
// `satellites` is a value, ref or getter of `[{ id, tleLine1, tleLine2 }]`.
// `positions` is a read-only Map of id -> { lat, lon, altKm, speedKmS }; ids that fail to propagate
// are left out.
export function useLiveFleet(
  satellites: MaybeRefOrGetter<Pick<Satellite, 'id' | 'tleLine1' | 'tleLine2'>[]>
) {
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
    () => toValue(satellites),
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

  onScopeDispose(() => clearInterval(timer))

  // A computed is a read-only view: callers cannot write to it and the Map is not wrapped in a proxy
  return { positions: computed(() => positions.value) }
}
