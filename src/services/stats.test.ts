import { describe, expect, it } from 'vitest'
import { analyzeSatellites, classifyOrbit, orbitElements, tleDetails } from './stats'
import { ALL, GEO, GPS, ISS, MOLNIYA } from '@/test/fixtures'

const MS_PER_DAY = 86_400_000

describe('orbitElements', () => {
  it('derives a low, near-circular orbit for the ISS', () => {
    const elements = orbitElements(ISS.tleLine2)!
    expect(elements.inclination).toBe(51.6416)
    expect(elements.periodMin).toBeCloseTo(91.6, 1)
    expect(elements.perigeeKm).toBeGreaterThan(330)
    expect(elements.apogeeKm).toBeLessThan(370)
  })

  it('returns null for a malformed line or zero mean motion', () => {
    expect(orbitElements('2 garbage')).toBeNull()
    expect(orbitElements(ISS.tleLine2.replace('15.72125391', ' 0.00000000'))).toBeNull()
  })
})

describe('classifyOrbit', () => {
  it.each([
    [ISS, 'LEO'],
    [GPS, 'MEO'],
    [GEO, 'GEO'],
    [MOLNIYA, 'HEO']
  ])('classifies $name as %s', (sat, expected) => {
    expect(classifyOrbit(orbitElements(sat.tleLine2)!)).toBe(expected)
  })
})

describe('tleDetails', () => {
  it('reads launch year and designator with the 1957 pivot', () => {
    const details = tleDetails(ISS.tleLine1)
    expect(details.launchYear).toBe(1998)
    expect(details.designator).toBe('1998-067A')
    expect(tleDetails(GEO.tleLine1).launchYear).toBe(2016)
  })

  it('computes the element-set age, never negative', () => {
    const epochMs = tleDetails(ISS.tleLine1).epochMs!
    expect(tleDetails(ISS.tleLine1, epochMs + 10 * MS_PER_DAY).ageDays).toBeCloseTo(10, 10)
    expect(tleDetails(ISS.tleLine1, epochMs - MS_PER_DAY).ageDays).toBe(0)
  })
})

describe('analyzeSatellites', () => {
  it('counts orbit classes and finds extremes', () => {
    const stats = analyzeSatellites(ALL)
    expect(stats.classCounts).toEqual({ LEO: 1, MEO: 1, GEO: 1, HEO: 1 })
    expect(stats.highest!.name).toBe(MOLNIYA.name)
    expect(stats.fastest!.name).toBe(ISS.name)
  })

  it('skips unreadable satellites but still counts them, and handles an empty catalog', () => {
    const broken = { name: 'BROKEN', tleLine1: ISS.tleLine1, tleLine2: '2 garbage' }
    const result = analyzeSatellites([ISS, broken])
    expect(result.total).toBe(2)
    expect(result.analyzed).toBe(1)
    expect(analyzeSatellites([]).highest).toBeNull()
  })
})
