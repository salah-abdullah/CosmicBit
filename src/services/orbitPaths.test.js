import { describe, expect, it } from 'vitest'
import * as satellite from 'satellite.js'
import {
  ORBIT_PASSES, PASS_SAMPLES_PER_ORBIT, RING_SAMPLES,
  ringToEcf, sampleOrbitPasses, sampleRing, splitBySunlight
} from './orbitPaths'
import { ISS } from '@/test/fixtures'

const satrec = satellite.twoline2satrec(ISS.tleLine1, ISS.tleLine2)
const EPOCH_MS = Date.parse('2008-09-20T12:25:40Z')

function distanceKm(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
}

describe('sampleOrbitPasses', () => {
  const passes = sampleOrbitPasses(satrec, EPOCH_MS)

  it('samples the previous, current and next orbit', () => {
    expect(Object.keys(passes)).toEqual(ORBIT_PASSES.map(pass => pass.key))
    for (const { points, litFlags } of Object.values(passes)) {
      expect(points).toHaveLength(PASS_SAMPLES_PER_ORBIT + 1)
      expect(litFlags).toHaveLength(points.length)
    }
  })

  it('joins the windows end to end', () => {
    expect(distanceKm(passes.past.points.at(-1), passes.current.points[0])).toBeLessThan(1e-6)
    expect(distanceKm(passes.current.points.at(-1), passes.next.points[0])).toBeLessThan(1e-6)
  })

  it('stays at ISS altitude', () => {
    const radius = Math.hypot(...Object.values(passes.current.points[0]))
    expect(radius).toBeGreaterThan(6600)
    expect(radius).toBeLessThan(6800)
  })

  it('returns null for an element set without a period', () => {
    expect(sampleOrbitPasses({ ...satrec, no: 0 }, EPOCH_MS)).toBeNull()
  })
})

describe('sampleRing and ringToEcf', () => {
  const ring = sampleRing(satrec, EPOCH_MS)

  it('samples one revolution in the inertial frame', () => {
    expect(ring.eci).toHaveLength(RING_SAMPLES)
    expect(ring.litFlags).toHaveLength(RING_SAMPLES)
  })

  it('closes the loop in Earth-fixed coordinates', () => {
    const { points, litFlags } = ringToEcf(ring, new Date(EPOCH_MS))
    expect(points).toHaveLength(RING_SAMPLES + 1)
    expect(litFlags).toHaveLength(RING_SAMPLES + 1)
    expect(points.at(-1)).toEqual(points[0])
  })

  it('turns with the Earth: the same ring lands elsewhere an hour later', () => {
    const now = ringToEcf(ring, new Date(EPOCH_MS)).points[0]
    const later = ringToEcf(ring, new Date(EPOCH_MS + 3600000)).points[0]
    expect(distanceKm(now, later)).toBeGreaterThan(1000)
  })
})

describe('splitBySunlight', () => {
  const p = index => ({ x: index, y: 0, z: 0 })
  const line = { points: [p(0), p(1), p(2), p(3), p(4)], litFlags: [true, true, false, false, true] }

  it('splits into sunlit and shadow pieces sharing their boundary samples', () => {
    const pieces = splitBySunlight(line)
    expect(pieces[0]).toEqual({ isSunlit: true, points: [p(0), p(1), p(2)] })
    expect(pieces[1]).toEqual({ isSunlit: false, points: [p(2), p(3), p(4)] })
  })

  it('drops pieces too short to draw', () => {
    // The final sunlit run is the single sample 4, which the shadow piece already reaches
    expect(splitBySunlight(line)).toHaveLength(2)
  })

  it('keeps the whole line as one sunlit piece when disabled', () => {
    expect(splitBySunlight(line, false)).toEqual([{ isSunlit: true, points: line.points }])
  })
})
