import * as satellite from 'satellite.js'
import { describe, expect, it } from 'vitest'
import {
  ORBIT_PASSES,
  PASS_SAMPLES_PER_ORBIT,
  currentOrbitSpan,
  sampleOrbitPasses,
  splitBySunlight
} from './orbitPaths'
import { ISS } from '@/test/fixtures'

const NEAR_EPOCH_MS = Date.UTC(2008, 8, 20, 12, 30)
const MS_PER_MINUTE = 60000
const issSatrec = () => satellite.twoline2satrec(ISS.tleLine1, ISS.tleLine2)

describe('currentOrbitSpan', () => {
  it('spans one revolution around now, close to the mean period', () => {
    const span = currentOrbitSpan(issSatrec(), NEAR_EPOCH_MS)!
    expect(span.startMs).toBeLessThanOrEqual(NEAR_EPOCH_MS)
    expect(span.endMs).toBeGreaterThan(NEAR_EPOCH_MS)
    expect(span.periodMs).toBe(span.endMs - span.startMs)
    expect(span.periodMs / MS_PER_MINUTE).toBeGreaterThan(90)
    expect(span.periodMs / MS_PER_MINUTE).toBeLessThan(93)
  })

  it('starts the revolution on the equator, heading north', () => {
    const satrec = issSatrec()
    const { startMs } = currentOrbitSpan(satrec, NEAR_EPOCH_MS)!
    const before = satellite.propagate(satrec, new Date(startMs - 1000))!.position.z
    const after = satellite.propagate(satrec, new Date(startMs + 1000))!.position.z
    expect(before).toBeLessThan(0)
    expect(after).toBeGreaterThan(0)
  })

  it('returns null for a decayed element set', () => {
    const decayed = issSatrec()
    decayed.no = 0
    expect(currentOrbitSpan(decayed, NEAR_EPOCH_MS)).toBeNull()
  })
})

describe('sampleOrbitPasses', () => {
  const satrec = issSatrec()
  const span = currentOrbitSpan(satrec, NEAR_EPOCH_MS)!
  const passes = sampleOrbitPasses(satrec, span)

  it('returns the previous, current and next orbit', () => {
    expect(Object.keys(passes)).toEqual(ORBIT_PASSES.map(pass => pass.key))
  })

  it('samples every orbit evenly with one sunlit flag per point', () => {
    for (const { points, litFlags } of Object.values(passes)) {
      expect(points).toHaveLength(PASS_SAMPLES_PER_ORBIT + 1)
      expect(litFlags).toHaveLength(points.length)
      for (const { x, y, z } of points) expect([x, y, z].every(Number.isFinite)).toBe(true)
    }
  })

  it('joins neighbouring orbits at the same point', () => {
    expect(passes.past.points.at(-1)).toEqual(passes.current.points[0])
    expect(passes.current.points.at(-1)).toEqual(passes.next.points[0])
  })

  it('keeps the points at orbital altitude', () => {
    const { x, y, z } = passes.current.points[0]
    const radiusKm = Math.hypot(x, y, z)
    expect(radiusKm).toBeGreaterThan(6600)
    expect(radiusKm).toBeLessThan(6900)
  })
})

describe('splitBySunlight', () => {
  const points = [1, 2, 3, 4, 5].map(x => ({ x, y: 0, z: 0 }))
  const line = { points, litFlags: [true, true, false, false, true] }

  it('splits the line at sunlight changes, sharing boundary samples', () => {
    const pieces = splitBySunlight(line)
    expect(pieces.map(piece => piece.isSunlit)).toEqual([true, false])
    expect(pieces[0].points).toEqual(points.slice(0, 3))
    expect(pieces[1].points).toEqual(points.slice(2, 5))
  })

  it('returns one sunlit piece when sunlight colouring is off', () => {
    expect(splitBySunlight(line, false)).toEqual([{ isSunlit: true, points }])
  })

  it('returns nothing for an empty line', () => {
    expect(splitBySunlight({ points: [], litFlags: [] })).toEqual([])
    expect(splitBySunlight({ points: [], litFlags: [] }, false)).toEqual([])
  })
})
