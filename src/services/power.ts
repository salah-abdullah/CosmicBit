import * as satellite from 'satellite.js'
import { ORBIT_PASSES, currentOrbitSpan } from '@/services/orbitPaths'
import { isSunlit } from '@/services/sun'
import type { SatRec } from '@/types'
import { DEFAULT_POWER, simulateBattery, summarizeBattery, type PowerSettings } from '@/services/battery'

const SAMPLES_PER_ORBIT = 180
const MS_PER_MINUTE = 60000

// Sunlight and simulated battery level for the previous, current and next orbit of a satellite,
// the same node-to-node orbits as the ground track.
// `minutes[i]` is the time of sample i relative to now, so sample `nowIndex` is "now".
// Returns null for decayed or malformed element sets.
export function orbitPowerProfile(satrec: SatRec, nowMs: number, power: PowerSettings = DEFAULT_POWER) {
  const span = currentOrbitSpan(satrec, nowMs)
  if (!span) return null

  // Steps are counted from now so one sample falls exactly on "now"
  const stepMs = span.periodMs / SAMPLES_PER_ORBIT
  const stepMinutes = stepMs / MS_PER_MINUTE
  const firstStep = Math.round((span.startMs + ORBIT_PASSES[0]!.from * span.periodMs - nowMs) / stepMs)
  const lastStep = Math.round((span.startMs + ORBIT_PASSES.at(-1)!.to * span.periodMs - nowMs) / stepMs)
  const nowIndex = -firstStep
  const minutes: number[] = []
  const litFlags: boolean[] = []

  for (let step = firstStep; step <= lastStep; step++) {
    const offsetMinutes = step * stepMinutes
    const date = new Date(nowMs + offsetMinutes * MS_PER_MINUTE)
    const position = satellite.propagate(satrec, date)?.position
    if (!position || ![position.x, position.y, position.z].every(Number.isFinite)) return null
    minutes.push(offsetMinutes)
    litFlags.push(isSunlit(position, date))
  }

  const percents = simulateBattery(litFlags, stepMinutes, power)
  return {
    minutes,
    litFlags,
    percents,
    nowIndex,
    summary: summarizeBattery(percents, litFlags, stepMinutes, nowIndex, power)
  }
}
