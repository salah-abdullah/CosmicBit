// Splitting a ground track into map-edge-to-map-edge sweeps, so each orbit on a flat map is one
// unbroken line from one edge to the other.

import type { TrackSample } from '@/types'

const ANTIMERIDIAN_JUMP_DEG = 180
// The previous, current and next sweep: 4 boundaries
const SWEEP_COUNT = 3

// True when the line between two [lat, lon, …] samples wraps around the antimeridian
export function crossesAntimeridian(a: TrackSample, b: TrackSample) {
  return Math.abs(b[1] - a[1]) > ANTIMERIDIAN_JUMP_DEG
}

// How far (0 … 1) along the line between two samples it crosses the antimeridian
function crossingFraction([, lon1]: TrackSample, [, lon2]: TrackSample) {
  const isEastbound = lon1 > 0 // leaves at +180 and re-enters at -180
  const lon2Unwrapped = isEastbound ? lon2 + 360 : lon2 - 360
  return ((isEastbound ? 180 : -180) - lon1) / (lon2Unwrapped - lon1)
}

// Latitude where the line between two samples crosses the antimeridian (lon 180 / -180)
export function crossingLat(a: TrackSample, b: TrackSample) {
  return a[0] + crossingFraction(a, b) * (b[0] - a[0])
}

// Time (third element) at which the line between two samples crosses the antimeridian
function crossingTime(a: TrackSample, b: TrackSample) {
  return a[2] + crossingFraction(a, b) * (b[2] - a[2])
}

// Map-edge points where the track leaves (before `index`) and re-enters (at `index`)
function edgePoints(samples: TrackSample[], index: number) {
  const before = samples[index - 1]!
  const lat = crossingLat(before, samples[index]!)
  const exitLon = before[1] > 0 ? 180 : -180
  return { exit: [lat, exitLon] as const, entry: [lat, -exitLon] as const }
}

// `samples` are [lat, lon, t] with t in orbits from now. Returns the previous, current and next
// sweep between antimeridian crossings as { track, endOrbits }: track points are [lat, lon, t]
// with t remapped to -1 … 0 (previous), 0 … 1 (current) and 1 … 2 (next), and endOrbits is when
// the current sweep ends, in orbits from now. Returns null when the samples do not hold three
// whole sweeps or a sweep is longer than `maxSweepOrbits` (slow tracks such as GEO or GPS).
export function sweepTrack(samples: TrackSample[], maxSweepOrbits: number) {
  const crossings: number[] = []
  for (let i = 1; i < samples.length; i++) {
    if (crossesAntimeridian(samples[i - 1]!, samples[i]!)) crossings.push(i)
  }
  const nextCrossing = crossings.findIndex(index => samples[index]![2] > 0)
  if (nextCrossing < 2 || nextCrossing + 1 >= crossings.length) return null

  const bounds = crossings.slice(nextCrossing - 2, nextCrossing + 2)
  const track: TrackSample[] = []
  for (let k = 0; k < SWEEP_COUNT; k++) {
    const from = bounds[k]!
    const to = bounds[k + 1]!
    if (samples[to]![2] - samples[from]![2] > maxSweepOrbits) return null
    track.push([...edgePoints(samples, from).entry, k - 1] as TrackSample)
    // Half a step in from the edges, so every piece's midpoint falls inside its own sweep
    for (let j = from; j < to; j++) {
      track.push([samples[j]![0], samples[j]![1], k - 1 + (j - from + 0.5) / (to - from)])
    }
    track.push([...edgePoints(samples, to).exit, k] as TrackSample)
  }
  return { track, endOrbits: crossingTime(samples[bounds[2]! - 1]!, samples[bounds[2]!]!) }
}
