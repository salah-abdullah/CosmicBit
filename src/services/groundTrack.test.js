import { describe, expect, it } from 'vitest'
import { crossesAntimeridian, crossingLat, sweepTrack } from './groundTrack'

const SAMPLES_PER_SWEEP = 36
const DEG_PER_SAMPLE = 360 / SAMPLES_PER_SWEEP
const MAX_SWEEP_ORBITS = 1.5

// An eastbound track that wraps around the map once per orbit, starting at `startLon`
function syntheticTrack(startLon, sweeps = 5) {
  const samples = []
  const total = sweeps * SAMPLES_PER_SWEEP
  for (let i = -total / 2; i <= total / 2; i++) {
    const unwrapped = startLon + i * DEG_PER_SAMPLE
    const lon = ((((unwrapped + 180) % 360) + 360) % 360) - 180
    samples.push([Math.sin(unwrapped / 57.3) * 50, lon, i / SAMPLES_PER_SWEEP])
  }
  return samples
}

describe('crossesAntimeridian and crossingLat', () => {
  it('detects a wrap and interpolates the edge latitude', () => {
    expect(crossesAntimeridian([0, 175], [10, -175])).toBe(true)
    expect(crossesAntimeridian([0, 10], [10, 20])).toBe(false)
    expect(crossingLat([0, 175], [10, -175])).toBeCloseTo(5)
  })
})

describe('sweepTrack', () => {
  const { track, endOrbits } = sweepTrack(syntheticTrack(13), MAX_SWEEP_ORBITS)

  it('runs each orbit from one map edge to the other', () => {
    const starts = track.filter(([, , t]) => Number.isInteger(t))
    // Each sweep starts at -180 and ends at +180 (eastbound)
    expect(starts.filter(([, lon]) => lon === -180)).toHaveLength(3)
    expect(starts.filter(([, lon]) => lon === 180)).toHaveLength(3)
  })

  it('keeps every orbit unbroken: no jump inside a sweep', () => {
    for (let i = 1; i < track.length; i++) {
      const isHandover = Math.abs(track[i - 1][1]) === 180 && Math.abs(track[i][1]) === 180
      if (!isHandover) expect(crossesAntimeridian(track[i - 1], track[i])).toBe(false)
    }
  })

  it('puts every piece of a sweep strictly inside its own time range', () => {
    for (let i = 1; i < track.length; i++) {
      const isHandover = Math.abs(track[i - 1][1]) === 180 && Math.abs(track[i][1]) === 180
      if (isHandover) continue
      const mid = (track[i - 1][2] + track[i][2]) / 2
      expect(Number.isInteger(mid)).toBe(false)
    }
  })

  it('remaps time to -1 … 2 and ends the current sweep at the next crossing', () => {
    expect(track[0][2]).toBe(-1)
    expect(track.at(-1)[2]).toBe(2)
    // Starting at 13° east, the track reaches 180° after (180 - 13) / 360 of an orbit
    expect(endOrbits).toBeCloseTo((180 - 13) / 360, 5)
  })

  it('returns null when there are not three whole sweeps', () => {
    expect(sweepTrack(syntheticTrack(13, 2), MAX_SWEEP_ORBITS)).toBeNull()
  })

  it('returns null for sweeps longer than the limit', () => {
    expect(sweepTrack(syntheticTrack(13), 0.5)).toBeNull()
  })
})
