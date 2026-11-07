import { describe, expect, it } from 'vitest'
import { isChecksumValid, parseTleElements } from './tleElements'
import { ISS, MOLNIYA } from '@/test/fixtures'

describe('isChecksumValid', () => {
  it('accepts correct lines and rejects tampered or truncated ones', () => {
    expect(isChecksumValid(ISS.tleLine1)).toBe(true)
    expect(isChecksumValid(ISS.tleLine2)).toBe(true)
    expect(isChecksumValid(ISS.tleLine2.replace('51.6416', '51.6417'))).toBe(false)
    expect(isChecksumValid(ISS.tleLine1.slice(0, 60))).toBe(false)
  })

  it('counts a minus sign as 1', () => {
    expect(isChecksumValid(ISS.tleLine1.replace('-.00002182', '+.00002182'))).toBe(false)
  })
})

describe('parseTleElements', () => {
  const iss = parseTleElements(ISS.tleLine1, ISS.tleLine2)

  it('reads the angular elements and the implied-decimal eccentricity', () => {
    expect(iss.inclination).toBe(51.6416)
    expect(iss.raan).toBe(247.4627)
    expect(iss.eccentricity).toBeCloseTo(0.0006703, 10)
  })

  it('decodes B* in exponent notation', () => {
    expect(iss.bstar).toBeCloseTo(-0.11606e-4, 12)
  })

  it('derives period and altitudes from mean motion', () => {
    expect(iss.periodMin).toBeCloseTo(1440 / 15.72125391, 6)
    expect(iss.perigeeKm).toBeGreaterThan(330)
    expect(iss.apogeeKm).toBeLessThan(370)
  })

  it('reports a high apogee for an elliptical orbit', () => {
    const molniya = parseTleElements(MOLNIYA.tleLine1, MOLNIYA.tleLine2)
    expect(molniya.apogeeKm).toBeGreaterThan(35000)
    expect(molniya.perigeeKm).toBeLessThan(2000)
  })
})
