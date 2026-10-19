import * as satellite from 'satellite.js'
import { orbitPeriodMinutes } from '@/services/stats'
import { isSunlit, sunlitRuns } from '@/services/sun'

// Orbit lines for the globe, in Earth-fixed (ECF) km, with a sunlit flag per sample.

const MS_PER_MINUTE = 60000
export const RING_SAMPLES = 360
export const PASS_SAMPLES_PER_ORBIT = 180
// Orbit windows in periods from the start of the current orbit (its last ascending node);
// they share end points so the line is continuous
export const ORBIT_PASSES = [
  { key: 'past', from: -1, to: 0 },
  { key: 'current', from: 0, to: 1 },
  { key: 'next', from: 1, to: 2 }
]
// Steps per period when searching back for the ascending node, then bisection rounds
// (a 90-minute orbit in 180 steps is 30 s per step; 20 halvings bring that below a millisecond)
const NODE_SEARCH_STEPS = 180
const NODE_BISECTIONS = 20
// Share of a period past the expected next node to search back from when looking for it
const NEXT_NODE_MARGIN = 0.1

function isFiniteVector(vector) {
  return Boolean(vector) && [vector.x, vector.y, vector.z].every(Number.isFinite)
}

// Distance north (+) or south (-) of the equatorial plane (ECI z, km) at `ms`, or null
function zAt(satrec, ms) {
  const z = satellite.propagate(satrec, new Date(ms))?.position?.z
  return Number.isFinite(z) ? z : null
}

// Narrows a south-to-north crossing between `belowMs` (z < 0) and `aboveMs` (z >= 0)
function bisectNode(satrec, belowMs, aboveMs) {
  for (let i = 0; i < NODE_BISECTIONS; i++) {
    const midMs = (belowMs + aboveMs) / 2
    const z = zAt(satrec, midMs)
    if (z === null) break
    if (z < 0) belowMs = midMs
    else aboveMs = midMs
  }
  return aboveMs
}

// Time of the last ascending node (equator crossed heading north) at or before `nowMs`,
// or null when propagation fails or there is no crossing within one period.
function lastAscendingNodeMs(satrec, nowMs, periodMs) {
  const stepMs = periodMs / NODE_SEARCH_STEPS
  let laterMs = nowMs
  let laterZ = zAt(satrec, laterMs)
  if (laterZ === null) return null
  for (let i = 1; i <= NODE_SEARCH_STEPS + 1; i++) {
    const earlierMs = nowMs - i * stepMs
    const earlierZ = zAt(satrec, earlierMs)
    if (earlierZ === null) return null
    if (earlierZ < 0 && laterZ >= 0) return bisectNode(satrec, earlierMs, laterMs)
    laterMs = earlierMs
    laterZ = earlierZ
  }
  return null
}

// The revolution the satellite is on at `nowMs`, from its last ascending node to the next:
// { startMs, endMs, periodMs }, where periodMs is the node-to-node (nodal) period, which
// differs by a few seconds from the TLE mean motion. Without a node crossing the window is
// centred on now. Returns null for decayed or malformed element sets.
export function currentOrbitSpan(satrec, nowMs) {
  const periodMin = orbitPeriodMinutes(satrec)
  if (!periodMin) return null
  const meanPeriodMs = periodMin * MS_PER_MINUTE
  const startMs = lastAscendingNodeMs(satrec, nowMs, meanPeriodMs)
  if (startMs === null) {
    return { startMs: nowMs - meanPeriodMs / 2, endMs: nowMs + meanPeriodMs / 2, periodMs: meanPeriodMs }
  }
  // The next node is the last one before a little more than a period from now
  const searchFromMs = startMs + meanPeriodMs * (1 + NEXT_NODE_MARGIN)
  const nextMs = lastAscendingNodeMs(satrec, searchFromMs, meanPeriodMs)
  const endMs = nextMs > startMs ? nextMs : startMs + meanPeriodMs
  return { startMs, endMs, periodMs: endMs - startMs }
}

// Samples from `fromPeriods` to `toPeriods` orbits after `startMs`: { points, litFlags }
function samplePass(satrec, startMs, periodMs, fromPeriods, toPeriods) {
  const points = []
  const litFlags = []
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
export function sampleOrbitPasses(satrec, { startMs, periodMs }) {
  return Object.fromEntries(
    ORBIT_PASSES.map(({ key, from, to }) => [key, samplePass(satrec, startMs, periodMs, from, to)])
  )
}

// One revolution from `epochMs` in the inertial (ECI) frame, which is a closed ellipse:
// { eci: [...], litFlags: [...] }, or null for decayed or malformed element sets.
export function sampleRing(satrec, epochMs) {
  const periodMin = orbitPeriodMinutes(satrec)
  if (!periodMin) return null
  const eci = []
  const litFlags = []
  for (let i = 0; i < RING_SAMPLES; i++) {
    const date = new Date(epochMs + (i / RING_SAMPLES) * periodMin * MS_PER_MINUTE)
    const position = satellite.propagate(satrec, date)?.position
    if (!isFiniteVector(position)) continue
    eci.push(position)
    litFlags.push(isSunlit(position, date))
  }
  return { eci, litFlags }
}

// The ring rotated into Earth-fixed coordinates at `date`, closed back to its first point,
// so it stays still in space while the Earth turns beneath it.
export function ringToEcf(ring, date) {
  const gmst = satellite.gstime(date)
  const points = ring.eci.map(eci => satellite.eciToEcf(eci, gmst))
  const litFlags = [...ring.litFlags]
  if (points.length > 1) {
    points.push(points[0])
    litFlags.push(litFlags[0])
  }
  return { points, litFlags }
}

// Splits a sampled line into [{ isSunlit, points }] pieces. Neighbouring pieces share their
// boundary sample so there are no gaps. With `isEnabled` false the whole line is one sunlit piece.
export function splitBySunlight({ points, litFlags }, isEnabled = true) {
  if (!isEnabled) return points.length > 1 ? [{ isSunlit: true, points }] : []
  return sunlitRuns(litFlags)
    .map(({ isSunlit: isLit, start, end }) => ({ isSunlit: isLit, points: points.slice(start, end + 1) }))
    .filter(piece => piece.points.length > 1)
}
