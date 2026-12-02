import * as satellite from 'satellite.js'
import type { SatRec, Vec3 } from '@/types'
import { orbitPeriodMinutes } from '@/services/stats'
import { isSunlit, groupSunlitRuns } from '@/services/sun'

/**
 * Orbit paths for the globe.
 *
 * One revolution runs from one ascending-node crossing (equator heading north,
 * i.e. ECI z going from negative to positive) to the next.
 *
 * Two shapes of path are produced (set by the `orbitStyle` setting):
 *   passes — three real revolutions (previous / current / next) in Earth-fixed
 *            coordinates, each drifting west because Earth turns under the orbit
 *   ring   — one revolution in inertial coordinates, rotated into Earth-fixed at
 *            the current moment; a closed loop
 *
 * Each sample carries a sunlit flag (from sun.js) for colouring on the globe.
 *
 * Finding the current revolution: scan backward from `now` in small steps for
 * a sign change in z, then bisect to pin down the exact crossing.
 */

const MS_PER_MINUTE = 60000
export const PASS_SAMPLES_PER_ORBIT = 180
// Orbit windows in periods from the start of the current orbit (its last ascending node);
// they share end points so the line is continuous
export const ORBIT_PASSES = [
  { key: 'past', from: -1, to: 0 },
  { key: 'current', from: 0, to: 1 },
  { key: 'next', from: 1, to: 2 }
]
// Coarse scan + bisection parameters for the ascending-node search.
// A 90-minute orbit in 180 steps is 30 s per step; 20 halvings bring that below a millisecond.
const NODE_SCAN_STEPS_PER_PERIOD = 180
const NODE_BISECTIONS = 20
// Share of a period past the expected next node to search back from when looking for it
const NEXT_NODE_MARGIN = 0.1

function isFiniteVector(vector: Vec3 | false | null | undefined): vector is Vec3 {
  return !!vector && [vector.x, vector.y, vector.z].every(Number.isFinite)
}

// Distance north (+) or south (-) of the equatorial plane (ECI z, km) at `ms`, or null.
// z > 0 means the satellite is in the northern hemisphere; z = 0 is on the equator.
function eciZAt(satrec: SatRec, ms: number) {
  const position = satellite.propagate(satrec, new Date(ms))?.position
  const z = position ? position.z : NaN
  return Number.isFinite(z) ? z : null
}

// Narrows a south-to-north crossing between `belowMs` (z < 0) and `aboveMs` (z >= 0).
function bisectEquatorCrossing(satrec: SatRec, belowMs: number, aboveMs: number) {
  for (let i = 0; i < NODE_BISECTIONS; i++) {
    const midMs = (belowMs + aboveMs) / 2
    const z = eciZAt(satrec, midMs)
    if (z === null) break
    if (z < 0) belowMs = midMs
    else aboveMs = midMs
  }
  return aboveMs
}

// Time of the last ascending node (equator crossed heading north) at or before `nowMs`,
// or null when propagation fails or there is no crossing within one period.
function lastAscendingNodeMs(satrec: SatRec, nowMs: number, periodMs: number) {
  const stepMs = periodMs / NODE_SCAN_STEPS_PER_PERIOD
  let laterMs = nowMs
  let laterZ = eciZAt(satrec, laterMs)
  if (laterZ === null) return null
  for (let i = 1; i <= NODE_SCAN_STEPS_PER_PERIOD + 1; i++) {
    const earlierMs = nowMs - i * stepMs
    const earlierZ = eciZAt(satrec, earlierMs)
    if (earlierZ === null) return null
    if (earlierZ < 0 && laterZ >= 0) return bisectEquatorCrossing(satrec, earlierMs, laterMs)
    laterMs = earlierMs
    laterZ = earlierZ
  }
  return null
}

// The revolution the satellite is on at `nowMs`, from its last ascending node to the next:
// { startMs, endMs, periodMs }, where periodMs is the node-to-node (nodal) period, which
// differs by a few seconds from the TLE mean motion. Without a node crossing the window is
// centred on now. Returns null for decayed or malformed element sets.
export interface OrbitSpan {
  startMs: number
  endMs: number
  periodMs: number
}

export function currentOrbitSpan(satrec: SatRec, nowMs: number): OrbitSpan | null {
  const periodMin = orbitPeriodMinutes(satrec)
  if (!periodMin) return null
  const meanPeriodMs = periodMin * MS_PER_MINUTE

  // Start of the current revolution: the most recent ascending node.
  const currentStartMs = lastAscendingNodeMs(satrec, nowMs, meanPeriodMs)
  if (currentStartMs === null) {
    return { startMs: nowMs - meanPeriodMs / 2, endMs: nowMs + meanPeriodMs / 2, periodMs: meanPeriodMs }
  }

  // End of the current revolution = start of the next. Search backward from just past
  // one full period, so the ascending-node scan brackets the right crossing.
  const searchFromMs = currentStartMs + meanPeriodMs * (1 + NEXT_NODE_MARGIN)
  const nextStartMs = lastAscendingNodeMs(satrec, searchFromMs, meanPeriodMs)
  const endMs =
    nextStartMs !== null && nextStartMs > currentStartMs ? nextStartMs : currentStartMs + meanPeriodMs

  return { startMs: currentStartMs, endMs, periodMs: endMs - currentStartMs }
}

// Samples from `fromPeriods` to `toPeriods` orbits after `startMs`: { points, litFlags }
export interface SampledPass {
  points: Vec3[]
  litFlags: boolean[]
}

function samplePass(
  satrec: SatRec,
  startMs: number,
  periodMs: number,
  fromPeriods: number,
  toPeriods: number
): SampledPass {
  const points: Vec3[] = []
  const litFlags: boolean[] = []
  const steps = Math.round((toPeriods - fromPeriods) * PASS_SAMPLES_PER_ORBIT)
  for (let i = 0; i <= steps; i++) {
    const date = new Date(startMs + (fromPeriods + i / PASS_SAMPLES_PER_ORBIT) * periodMs)
    const eci = satellite.propagate(satrec, date)?.position
    if (!isFiniteVector(eci)) continue
    const ecf = satellite.eciToEcf(eci, satellite.gstime(date))
    if (!isFiniteVector(ecf)) continue
    points.push(ecf)
    litFlags.push(isSunlit(eci, date))
  }
  return { points, litFlags }
}

// The previous, current and next orbit as paths over the Earth, keyed by ORBIT_PASSES key,
// around the orbit `span` from currentOrbitSpan(). Each one lands further west than the
// last because the Earth turns underneath.
export function sampleOrbitPasses(
  satrec: SatRec,
  { startMs, periodMs }: Pick<OrbitSpan, 'startMs' | 'periodMs'>
) {
  return Object.fromEntries(
    ORBIT_PASSES.map(({ key, from, to }) => [key, samplePass(satrec, startMs, periodMs, from, to)])
  ) as Record<'past' | 'current' | 'next', SampledPass>
}

// Splits a sampled line into [{ isSunlit, points }] pieces. Neighbouring pieces share their
// boundary sample so there are no gaps. With `isEnabled` false the whole line is one sunlit piece.
export function splitBySunlight({ points, litFlags }: SampledPass, isEnabled = true) {
  if (!isEnabled) return points.length > 1 ? [{ isSunlit: true, points }] : []
  return groupSunlitRuns(litFlags)
    .map(({ isSunlit: isLit, start, end }) => ({ isSunlit: isLit, points: points.slice(start, end + 1) }))
    .filter(piece => piece.points.length > 1)
}
