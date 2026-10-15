import { describe, expect, it } from 'vitest'
import * as satellite from 'satellite.js'
import { isInEarthShadow, isSunlit, sunDirection, sunlitRuns } from './sun'
import { ISS } from '@/test/fixtures'

const MARCH_EQUINOX_2024 = new Date('2024-03-20T03:06:00Z')
const JUNE_SOLSTICE_2024 = new Date('2024-06-20T20:51:00Z')
const GEO_RADIUS_KM = 42164

describe('sunDirection', () => {
  it('points along the x axis at the March equinox', () => {
    const sun = sunDirection(MARCH_EQUINOX_2024)
    expect(sun.x).toBeCloseTo(1, 3)
    expect(sun.y).toBeCloseTo(0, 2)
    expect(sun.z).toBeCloseTo(0, 2)
  })

  it('is tilted by the obliquity at the June solstice', () => {
    const sun = sunDirection(JUNE_SOLSTICE_2024)
    expect(sun.x).toBeCloseTo(0, 2)
    expect(sun.y).toBeCloseTo(Math.cos(23.44 * Math.PI / 180), 2)
    expect(sun.z).toBeCloseTo(Math.sin(23.44 * Math.PI / 180), 2)
  })

  it('returns a unit vector', () => {
    const { x, y, z } = sunDirection(new Date('2026-10-14T12:00:00Z'))
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 10)
  })
})

describe('isInEarthShadow', () => {
  const sun = { x: 1, y: 0, z: 0 }

  it('is sunlit on the day side', () => {
    expect(isInEarthShadow({ x: 7000, y: 0, z: 0 }, sun)).toBe(false)
  })

  it('is in shadow straight behind the Earth', () => {
    expect(isInEarthShadow({ x: -7000, y: 0, z: 0 }, sun)).toBe(true)
  })

  it('is sunlit on the night side when outside the shadow cylinder', () => {
    expect(isInEarthShadow({ x: -7000, y: 6500, z: 0 }, sun)).toBe(false)
  })
})

describe('isSunlit', () => {
  // Geostationary satellites only pass through the shadow around the equinoxes
  it('puts a geostationary satellite opposite the Sun in eclipse at the equinox', () => {
    const sun = sunDirection(MARCH_EQUINOX_2024)
    const midnight = { x: -sun.x * GEO_RADIUS_KM, y: -sun.y * GEO_RADIUS_KM, z: 0 }
    expect(isSunlit(midnight, MARCH_EQUINOX_2024)).toBe(false)
  })

  it('keeps a geostationary satellite sunlit at the solstice', () => {
    const sun = sunDirection(JUNE_SOLSTICE_2024)
    const norm = Math.hypot(sun.x, sun.y)
    const midnight = { x: (-sun.x / norm) * GEO_RADIUS_KM, y: (-sun.y / norm) * GEO_RADIUS_KM, z: 0 }
    expect(isSunlit(midnight, JUNE_SOLSTICE_2024)).toBe(true)
  })

  it('has the ISS sunlit for roughly 55-75% of an orbit', () => {
    const satrec = satellite.twoline2satrec(ISS.tleLine1, ISS.tleLine2)
    const epoch = new Date('2008-09-20T12:25:40Z')
    const samples = 92
    let sunlit = 0
    for (let minute = 0; minute < samples; minute++) {
      const date = new Date(epoch.getTime() + minute * 60000)
      if (isSunlit(satellite.propagate(satrec, date).position, date)) sunlit++
    }
    expect(sunlit / samples).toBeGreaterThan(0.55)
    expect(sunlit / samples).toBeLessThan(0.75)
  })
})

describe('sunlitRuns', () => {
  it('returns nothing for no samples', () => {
    expect(sunlitRuns([])).toEqual([])
  })

  it('keeps a constant sequence as one run', () => {
    expect(sunlitRuns([true, true, true])).toEqual([{ isSunlit: true, start: 0, end: 2 }])
  })

  it('shares the boundary sample between neighbouring runs', () => {
    expect(sunlitRuns([true, true, false, false, true])).toEqual([
      { isSunlit: true, start: 0, end: 2 },
      { isSunlit: false, start: 2, end: 4 },
      { isSunlit: true, start: 4, end: 4 }
    ])
  })
})
