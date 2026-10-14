import { describe, expect, it } from 'vitest'
import {
  ORBIT_CLASSES,
  UNKNOWN_ORBIT_COLOR,
  analyzeSatellites,
  classifyOrbit,
  orbitClassOf,
  orbitColor,
  orbitElements,
  orbitPeriodMinutes,
  tleDetails
} from './stats'
import { ALL, GEO, GPS, ISS, MOLNIYA } from '@/test/fixtures'

const MS_PER_DAY = 86_400_000

describe('orbitElements', () => {
  it('derives a low, near-circular orbit for the ISS', () => {
    const elements = orbitElements(ISS.tleLine2)
    expect(elements.inclination).toBe(51.6416)
    expect(elements.periodMin).toBeCloseTo(91.6, 1)
    expect(elements.perigeeKm).toBeGreaterThan(330)
    expect(elements.apogeeKm).toBeLessThan(370)
  })

  it('returns null for a malformed line', () => {
    expect(orbitElements('2 garbage')).toBeNull()
  })

  it('returns null for a zero mean motion', () => {
    const zeroMotion = ISS.tleLine2.replace('15.72125391', ' 0.00000000')
    expect(orbitElements(zeroMotion)).toBeNull()
  })
})

describe('orbitPeriodMinutes', () => {
  it('converts mean motion in rad/min to a period', () => {
    expect(orbitPeriodMinutes({ no: (2 * Math.PI) / 90 })).toBeCloseTo(90, 10)
  })

  it('returns null without a valid satrec', () => {
    expect(orbitPeriodMinutes(null)).toBeNull()
    expect(orbitPeriodMinutes({ no: 0 })).toBeNull()
  })
})

describe('classifyOrbit', () => {
  it.each([
    [ISS, 'LEO'],
    [GPS, 'MEO'],
    [GEO, 'GEO'],
    [MOLNIYA, 'HEO']
  ])('classifies $name as %s', (sat, expected) => {
    expect(classifyOrbit(orbitElements(sat.tleLine2))).toBe(expected)
  })
})

describe('tleDetails', () => {
  it('reads launch year and designator with the 1957 pivot', () => {
    const details = tleDetails(ISS.tleLine1)
    expect(details.launchYear).toBe(1998)
    expect(details.designator).toBe('1998-067A')
    expect(tleDetails(GEO.tleLine1).launchYear).toBe(2016)
  })

  it('converts the epoch day-of-year to a timestamp', () => {
    const { epochMs } = tleDetails(ISS.tleLine1)
    expect(epochMs).toBeCloseTo(Date.UTC(2008, 0, 1) + 263.51782528 * MS_PER_DAY, -1)
  })

  it('computes the element-set age relative to `now`', () => {
    const { epochMs } = tleDetails(ISS.tleLine1)
    expect(tleDetails(ISS.tleLine1, epochMs + 10 * MS_PER_DAY).ageDays).toBeCloseTo(10, 10)
    // A clock behind the epoch never yields a negative age
    expect(tleDetails(ISS.tleLine1, epochMs - MS_PER_DAY).ageDays).toBe(0)
  })
})

describe('analyzeSatellites', () => {
  const stats = analyzeSatellites(ALL)

  it('counts every orbit class once', () => {
    expect(stats.total).toBe(4)
    expect(stats.analyzed).toBe(4)
    expect(stats.classCounts).toEqual({ LEO: 1, MEO: 1, GEO: 1, HEO: 1 })
  })

  it('finds the highest and fastest satellites', () => {
    expect(stats.highest.name).toBe(MOLNIYA.name)
    expect(stats.fastest.name).toBe(ISS.name)
  })

  it('reports the launch year range', () => {
    expect(stats.oldestLaunchYear).toBe(1998)
    expect(stats.newestLaunchYear).toBe(2016)
  })

  it('puts every analyzed satellite in an altitude band', () => {
    const banded = stats.altitudeBands.reduce((sum, band) => sum + band.value, 0)
    expect(banded).toBe(stats.analyzed)
  })

  it('skips satellites with unreadable elements but still counts them', () => {
    const broken = { name: 'BROKEN', tleLine1: ISS.tleLine1, tleLine2: '2 garbage' }
    const result = analyzeSatellites([ISS, broken])
    expect(result.total).toBe(2)
    expect(result.analyzed).toBe(1)
  })

  it('handles an empty catalog', () => {
    const empty = analyzeSatellites([])
    expect(empty.averageAltitudeKm).toBe(0)
    expect(empty.highest).toBeNull()
    expect(empty.medianTleAgeDays).toBeNull()
  })
})

describe('orbitClassOf', () => {
  it('classifies straight from line 2', () => {
    expect(orbitClassOf(ISS.tleLine2)).toBe('LEO')
    expect(orbitClassOf(GEO.tleLine2)).toBe('GEO')
  })

  it('returns null for a malformed line', () => {
    expect(orbitClassOf('2 garbage')).toBeNull()
  })
})

describe('orbitColor', () => {
  it('returns the class color, or grey when unknown', () => {
    expect(orbitColor('LEO')).toBe(ORBIT_CLASSES.find(cls => cls.key === 'LEO').color)
    expect(orbitColor(null)).toBe(UNKNOWN_ORBIT_COLOR)
  })
})
