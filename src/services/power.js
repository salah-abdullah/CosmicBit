import * as satellite from 'satellite.js'
import { orbitPeriodMinutes } from '@/services/stats'
import { isSunlit } from '@/services/sun'
import { DEFAULT_POWER, simulateBattery, summarizeBattery } from '@/services/battery'

const SAMPLES_PER_ORBIT = 180
// Previous, current and next orbit, like the ground track: 1.5 orbits either side of now
const HALF_SPAN_ORBITS = 1.5
const MS_PER_MINUTE = 60000

// Sunlight and simulated battery level for the previous, current and next orbit of a satellite.
// `minutes[i]` is the time of sample i relative to now, so sample `nowIndex` is "now".
// Returns null for decayed or malformed element sets.
export function orbitPowerProfile(satrec, nowMs, power = DEFAULT_POWER) {
  const periodMin = orbitPeriodMinutes(satrec)
  if (!periodMin) return null

  const stepMinutes = periodMin / SAMPLES_PER_ORBIT
  const nowIndex = Math.round(HALF_SPAN_ORBITS * SAMPLES_PER_ORBIT)
  const sampleCount = nowIndex * 2 + 1
  const minutes = []
  const litFlags = []

  for (let index = 0; index < sampleCount; index++) {
    const offsetMinutes = (index - nowIndex) * stepMinutes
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
