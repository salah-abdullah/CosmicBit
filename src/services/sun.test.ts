import { describe, expect, it } from 'vitest'
import {
  groupSunlitRuns,
  isInEarthShadow,
  isSunlit,
  subsolarPoint,
  sunDirectionECI,
  terminatorLatitude
} from './sun'

const MARCH_EQUINOX = new Date('2024-03-20T03:06:00Z')
const JUNE_SOLSTICE = new Date('2024-06-20T20:51:00Z')
const DECEMBER_SOLSTICE = new Date('2024-12-21T09:21:00Z')
const AXIAL_TILT_DEG = 23.44
const RAD_TO_DEG = 180 / Math.PI

describe('sunDirectionECI', () => {
  it('returns a unit vector', () => {
    const { x, y, z } = sunDirectionECI(new Date('2024-04-10T12:00:00Z'))
    expect(Math.hypot(x, y, z)).toBeCloseTo(1, 10)
  })

  it('points along +x with almost no z at the March equinox', () => {
    const sun = sunDirectionECI(MARCH_EQUINOX)
    expect(sun.x).toBeGreaterThan(0.99)
    expect(Math.abs(sun.z)).toBeLessThan(0.01)
  })

  it('reaches the axial tilt at the solstices', () => {
    const june = Math.asin(sunDirectionECI(JUNE_SOLSTICE).z) * RAD_TO_DEG
    const december = Math.asin(sunDirectionECI(DECEMBER_SOLSTICE).z) * RAD_TO_DEG
    expect(june).toBeCloseTo(AXIAL_TILT_DEG, 0)
    expect(december).toBeCloseTo(-AXIAL_TILT_DEG, 0)
  })
})

describe('subsolarPoint', () => {
  it('sits on the equator at the equinox and on a tropic at the solstices', () => {
    expect(Math.abs(subsolarPoint(MARCH_EQUINOX).lat)).toBeLessThan(0.5)
    expect(subsolarPoint(JUNE_SOLSTICE).lat).toBeCloseTo(AXIAL_TILT_DEG, 0)
    expect(subsolarPoint(DECEMBER_SOLSTICE).lat).toBeCloseTo(-AXIAL_TILT_DEG, 0)
  })

  it('is near the prime meridian at noon UTC (the equation of time is under 17 minutes)', () => {
    const { lon } = subsolarPoint(new Date('2024-05-01T12:00:00Z'))
    expect(Math.abs(lon)).toBeLessThan(5)
  })

  it('moves west by about 15 degrees per hour and stays within -180..180', () => {
    const before = subsolarPoint(new Date('2024-05-01T12:00:00Z')).lon
    const after = subsolarPoint(new Date('2024-05-01T13:00:00Z')).lon
    expect(before - after).toBeCloseTo(15, 0)
    for (let hour = 0; hour < 24; hour++) {
      const { lon } = subsolarPoint(new Date(Date.UTC(2024, 4, 1, hour)))
      expect(lon).toBeGreaterThanOrEqual(-180)
      expect(lon).toBeLessThanOrEqual(180)
    }
  })
})

describe('terminatorLatitude', () => {
  const subsolar = { lat: 20, lon: 0 }

  it('lies 90 degrees from the subsolar latitude on its own meridian', () => {
    expect(terminatorLatitude(0, subsolar)).toBeCloseTo(-70, 5)
  })

  it('crosses the equator 90 degrees of longitude away', () => {
    expect(terminatorLatitude(90, subsolar)).toBeCloseTo(0, 5)
    expect(terminatorLatitude(-90, subsolar)).toBeCloseTo(0, 5)
  })

  it('stays finite when the Sun is exactly over the equator', () => {
    const latitude = terminatorLatitude(0, { lat: 0, lon: 0 })
    expect(Number.isFinite(latitude)).toBe(true)
    expect(Math.abs(latitude)).toBeCloseTo(90, 3)
  })
})

describe('isInEarthShadow', () => {
  const sun = { x: 1, y: 0, z: 0 }

  it('is false on the sunward side', () => {
    expect(isInEarthShadow({ x: 7000, y: 0, z: 0 }, sun)).toBe(false)
  })

  it('is true directly behind the Earth', () => {
    expect(isInEarthShadow({ x: -7000, y: 0, z: 0 }, sun)).toBe(true)
  })

  it('depends on the distance from the Earth-Sun axis on the night side', () => {
    expect(isInEarthShadow({ x: -7000, y: 6000, z: 0 }, sun)).toBe(true)
    expect(isInEarthShadow({ x: -7000, y: 7000, z: 0 }, sun)).toBe(false)
  })
})

describe('isSunlit', () => {
  it('combines the sun vector and the shadow test', () => {
    const sun = sunDirectionECI(MARCH_EQUINOX)
    const behind = { x: -sun.x * 7000, y: -sun.y * 7000, z: -sun.z * 7000 }
    const ahead = { x: sun.x * 7000, y: sun.y * 7000, z: sun.z * 7000 }
    expect(isSunlit(behind, MARCH_EQUINOX)).toBe(false)
    expect(isSunlit(ahead, MARCH_EQUINOX)).toBe(true)
  })
})

describe('groupSunlitRuns', () => {
  it('returns no runs for no samples', () => {
    expect(groupSunlitRuns([])).toEqual([])
  })

  it('returns one run when the state never changes', () => {
    expect(groupSunlitRuns([true, true, true])).toEqual([{ isSunlit: true, start: 0, end: 2 }])
  })

  it('makes neighbouring runs share their boundary sample', () => {
    expect(groupSunlitRuns([true, true, false, false, true])).toEqual([
      { isSunlit: true, start: 0, end: 2 },
      { isSunlit: false, start: 2, end: 4 },
      { isSunlit: true, start: 4, end: 4 }
    ])
  })
})
