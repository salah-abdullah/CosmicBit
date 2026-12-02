import * as satellite from 'satellite.js'
import { describe, expect, it } from 'vitest'
import { orbitPowerProfile } from './power'
import { ISS } from '@/test/fixtures'

// Just after the ISS fixture's epoch (2008-09-20 12:25 UTC), where SGP4 is accurate
const NEAR_EPOCH_MS = Date.UTC(2008, 8, 20, 12, 30)
const issSatrec = () => satellite.twoline2satrec(ISS.tleLine1, ISS.tleLine2)

describe('orbitPowerProfile', () => {
  const profile = orbitPowerProfile(issSatrec(), NEAR_EPOCH_MS)!

  it('covers three orbits with one entry per sample in every series', () => {
    expect(profile).not.toBeNull()
    const { minutes, litFlags, percents } = profile
    expect(minutes.length).toBe(litFlags.length)
    expect(percents.length).toBe(litFlags.length)
    // 3 orbits at 180 samples each, plus the closing sample
    expect(minutes.length).toBeGreaterThanOrEqual(540)
    expect(minutes.length).toBeLessThanOrEqual(542)
  })

  it('places "now" exactly at minute 0', () => {
    expect(profile.minutes[profile.nowIndex]).toBe(0)
    expect(profile.minutes[0]).toBeLessThan(0)
    expect(profile.minutes.at(-1)).toBeGreaterThan(0)
  })

  it('sees both sunlight and eclipse over three low orbits', () => {
    expect(profile.litFlags).toContain(true)
    expect(profile.litFlags).toContain(false)
    expect(profile.summary.sunlitShare).toBeGreaterThan(0.4)
    expect(profile.summary.sunlitShare).toBeLessThan(0.9)
  })

  it('keeps the battery between 0 and 100 percent', () => {
    expect(Math.min(...profile.percents)).toBeGreaterThanOrEqual(0)
    expect(Math.max(...profile.percents)).toBeLessThanOrEqual(100)
  })

  it('returns null for a decayed element set', () => {
    const decayed = issSatrec()
    decayed.no = 0
    expect(orbitPowerProfile(decayed, NEAR_EPOCH_MS)).toBeNull()
  })
})
