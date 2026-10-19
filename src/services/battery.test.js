import { describe, expect, it } from 'vitest'
import * as satellite from 'satellite.js'
import { DEFAULT_POWER, simulateBattery, summarizeBattery } from './battery'
import { orbitPowerProfile } from './power'
import { currentOrbitSpan } from './orbitPaths'
import { ISS } from '@/test/fixtures'

const MS_PER_MINUTE = 60000

const POWER = { capacityWh: 100, loadW: 50, solarW: 150 }
const STEP_MINUTES = 6 // 0.1 h

describe('simulateBattery', () => {
  it('starts at the given level', () => {
    expect(simulateBattery([true, true], STEP_MINUTES, POWER, 0.5)[0]).toBe(50)
  })

  it('drains by load × time in shadow', () => {
    // 50 W for 0.1 h = 5 Wh = 5 % of 100 Wh
    const percents = simulateBattery([false, false, false], STEP_MINUTES, POWER)
    expect(percents[1]).toBeCloseTo(95)
    expect(percents[2]).toBeCloseTo(90)
  })

  it('charges by (solar − load) × time in sunlight and stops at full', () => {
    const percents = simulateBattery([true, true, true], STEP_MINUTES, POWER, 0.9)
    expect(percents[1]).toBeCloseTo(100) // 90 % + 10 % is capped at 100 %
    expect(percents[2]).toBe(100)
  })

  it('never drops below empty', () => {
    const percents = simulateBattery(new Array(50).fill(false), STEP_MINUTES, POWER)
    expect(Math.min(...percents)).toBe(0)
  })

  it('drains in sunlight when the panels cannot cover the load', () => {
    const weak = { ...POWER, solarW: 20 }
    expect(simulateBattery([true, true], STEP_MINUTES, weak)[1]).toBeCloseTo(97)
  })

  it('returns zeros for a battery without capacity', () => {
    expect(simulateBattery([true, false], STEP_MINUTES, { ...POWER, capacityWh: 0 })).toEqual([0, 0])
  })
})

describe('summarizeBattery', () => {
  const flags = [true, true, false, false, true]
  const percents = simulateBattery(flags, STEP_MINUTES, POWER)

  it('reports the time until the next change of light', () => {
    expect(summarizeBattery(percents, flags, STEP_MINUTES, 0, POWER).minutesToChange).toBe(2 * STEP_MINUTES)
    expect(summarizeBattery(percents, flags, STEP_MINUTES, 2, POWER).minutesToChange).toBe(2 * STEP_MINUTES)
  })

  it('reports no change when the light stays the same until the end', () => {
    expect(summarizeBattery(percents, flags, STEP_MINUTES, 4, POWER).minutesToChange).toBeNull()
  })

  it('names the state', () => {
    const half = simulateBattery(flags, STEP_MINUTES, POWER, 0.5)
    expect(summarizeBattery(percents, flags, STEP_MINUTES, 0, POWER).state).toBe('full')
    expect(summarizeBattery(half, flags, STEP_MINUTES, 1, POWER).state).toBe('charging')
    expect(summarizeBattery(half, flags, STEP_MINUTES, 3, POWER).state).toBe('discharging')
  })

  it('finds the lowest level and the sunlit share', () => {
    const summary = summarizeBattery(percents, flags, STEP_MINUTES, 0, POWER)
    expect(summary.minPercent).toBe(Math.min(...percents))
    expect(summary.sunlitShare).toBeCloseTo(3 / 5)
  })
})

describe('orbitPowerProfile', () => {
  const satrec = satellite.twoline2satrec(ISS.tleLine1, ISS.tleLine2)
  const epochMs = Date.parse('2008-09-20T12:25:40Z')

  it('covers the previous, current and next orbit, node to node, with a sample on "now"', () => {
    const profile = orbitPowerProfile(satrec, epochMs)
    const span = currentOrbitSpan(satrec, epochMs)
    const stepMinutes = span.periodMs / MS_PER_MINUTE / 180
    const startMinutes = (span.startMs - span.periodMs - epochMs) / MS_PER_MINUTE
    const endMinutes = (span.endMs + span.periodMs - epochMs) / MS_PER_MINUTE
    expect(profile.minutes[profile.nowIndex]).toBe(0)
    expect(Math.abs(profile.minutes[0] - startMinutes)).toBeLessThanOrEqual(stepMinutes / 2)
    expect(Math.abs(profile.minutes.at(-1) - endMinutes)).toBeLessThanOrEqual(stepMinutes / 2)
    expect(profile.percents).toHaveLength(profile.minutes.length)
  })

  it('charges and drains with the default power budget', () => {
    const { summary } = orbitPowerProfile(satrec, epochMs, DEFAULT_POWER)
    expect(summary.minPercent).toBeLessThan(100)
    expect(summary.sunlitShare).toBeGreaterThan(0.55)
    expect(summary.sunlitShare).toBeLessThan(0.75)
  })

  it('only drains without solar power', () => {
    const { percents } = orbitPowerProfile(satrec, epochMs, { ...DEFAULT_POWER, solarW: 0 })
    expect(percents.every((value, index) => index === 0 || value <= percents[index - 1])).toBe(true)
  })

  it('returns null for an element set that cannot be propagated', () => {
    expect(orbitPowerProfile({ ...satrec, no: 0 }, epochMs)).toBeNull()
  })
})
