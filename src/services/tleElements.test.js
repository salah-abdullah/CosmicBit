import { describe, expect, it } from 'vitest'
import { isChecksumValid, parseTleElements } from './tleElements'
import { ISS, MOLNIYA } from '@/test/fixtures'

describe('isChecksumValid', () => {
  it('accepts lines with a correct checksum', () => {
    expect(isChecksumValid(ISS.tleLine1)).toBe(true)
    expect(isChecksumValid(ISS.tleLine2)).toBe(true)
  })

  it('rejects a line with a tampered digit', () => {
    const tampered = ISS.tleLine2.replace('51.6416', '51.6417')
    expect(isChecksumValid(tampered)).toBe(false)
  })

  it('counts a minus sign as 1', () => {
    // Swapping '-' for '+' changes the sum by one, so the original checksum no longer matches
    const flipped = ISS.tleLine1.replace('-.00002182', '+.00002182')
    expect(isChecksumValid(flipped)).toBe(false)
  })

  it('rejects truncated lines', () => {
    expect(isChecksumValid(ISS.tleLine1.slice(0, 60))).toBe(false)
  })
})

describe('parseTleElements', () => {
  const iss = parseTleElements(ISS.tleLine1, ISS.tleLine2)

  it('reads the angular elements from line 2', () => {
    expect(iss.inclination).toBe(51.6416)
    expect(iss.raan).toBe(247.4627)
    expect(iss.argOfPerigee).toBe(130.536)
    expect(iss.meanAnomaly).toBe(325.0288)
  })

  it('applies the implied leading decimal point to eccentricity', () => {
    expect(iss.eccentricity).toBeCloseTo(0.0006703, 10)
  })

  it('decodes B* and the second derivative in exponent notation', () => {
    expect(iss.bstar).toBeCloseTo(-0.11606e-4, 12)
    expect(iss.meanMotionDdot).toBe(0)
    expect(iss.meanMotionDot).toBeCloseTo(-0.00002182, 10)
  })

  it('derives period and altitudes from mean motion', () => {
    expect(iss.meanMotion).toBeCloseTo(15.72125391, 8)
    expect(iss.periodMin).toBeCloseTo(1440 / 15.72125391, 6)
    expect(iss.perigeeKm).toBeGreaterThan(330)
    expect(iss.apogeeKm).toBeLessThan(370)
    expect(iss.apogeeKm).toBeGreaterThan(iss.perigeeKm)
  })

  it('reads metadata fields', () => {
    expect(iss.classification).toBe('Unclassified')
    expect(iss.elementSet).toBe(292)
    expect(iss.revolutionNumber).toBe(56353)
    expect(iss.isChecksumValid).toBe(true)
  })

  it('reports a high apogee for an elliptical orbit', () => {
    const molniya = parseTleElements(MOLNIYA.tleLine1, MOLNIYA.tleLine2)
    expect(molniya.eccentricity).toBeCloseTo(0.71, 10)
    expect(molniya.bstar).toBeCloseTo(0.1e-3, 12)
    expect(molniya.apogeeKm).toBeGreaterThan(35000)
    expect(molniya.perigeeKm).toBeLessThan(2000)
  })

  it('flags an invalid checksum', () => {
    const tampered = ISS.tleLine2.replace('51.6416', '51.6417')
    expect(parseTleElements(ISS.tleLine1, tampered).isChecksumValid).toBe(false)
  })
})
