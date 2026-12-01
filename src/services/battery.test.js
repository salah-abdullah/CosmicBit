import { describe, expect, it } from 'vitest'
import { DEFAULT_POWER, simulateBattery, summarizeBattery } from './battery'

// Default model: 100 Wh battery, 50 W load, 120 W solar, so +70 W net in sunlight and -50 W in shadow
const HOUR_MINUTES = 60

describe('simulateBattery', () => {
  it('starts at the starting fraction and charges in sunlight', () => {
    const percents = simulateBattery([true, true], HOUR_MINUTES, DEFAULT_POWER, 0.2)
    expect(percents[0]).toBeCloseTo(20)
    expect(percents[1]).toBeCloseTo(90)
  })

  it('drains in shadow', () => {
    const percents = simulateBattery([false, false], HOUR_MINUTES)
    expect(percents[0]).toBeCloseTo(100)
    expect(percents[1]).toBeCloseTo(50)
  })

  it('never goes above full or below empty', () => {
    const full = simulateBattery([true, true, true], HOUR_MINUTES)
    const empty = simulateBattery([false, false, false, false], HOUR_MINUTES)
    expect(Math.max(...full)).toBe(100)
    expect(Math.min(...empty)).toBe(0)
  })

  it('clamps an out-of-range starting fraction', () => {
    expect(simulateBattery([true], HOUR_MINUTES, DEFAULT_POWER, 5)[0]).toBe(100)
    expect(simulateBattery([true], HOUR_MINUTES, DEFAULT_POWER, -1)[0]).toBe(0)
  })

  it('returns zeros for a battery without capacity', () => {
    expect(simulateBattery([true, false], HOUR_MINUTES, { ...DEFAULT_POWER, capacityWh: 0 })).toEqual([0, 0])
  })

  it('returns an empty list for no samples', () => {
    expect(simulateBattery([], HOUR_MINUTES)).toEqual([])
  })
})

describe('summarizeBattery', () => {
  const stepMinutes = 30

  it('reports "full" when sunlit and topped up, with the time until shadow', () => {
    const lit = [true, true, false, false]
    const summary = summarizeBattery(simulateBattery(lit, stepMinutes), lit, stepMinutes, 0)
    expect(summary).toMatchObject({ isLitNow: true, state: 'full', percentNow: 100, minutesToChange: 60 })
    expect(summary.sunlitShare).toBe(0.5)
  })

  it('reports "charging" while sunlit and below full', () => {
    const lit = [true, true]
    const percents = simulateBattery(lit, stepMinutes, DEFAULT_POWER, 0.5)
    expect(summarizeBattery(percents, lit, stepMinutes, 1).state).toBe('charging')
  })

  it('reports "discharging" in shadow, with no change inside the window', () => {
    const lit = [true, false, false]
    const summary = summarizeBattery(simulateBattery(lit, stepMinutes), lit, stepMinutes, 1)
    expect(summary.state).toBe('discharging')
    expect(summary.minutesToChange).toBeNull()
    expect(summary.minPercent).toBeCloseTo(summary.percentNow - 25)
  })

  it('reports "discharging" in sunlight when the load exceeds the solar power', () => {
    const power = { ...DEFAULT_POWER, solarW: 40 }
    const lit = [true, true]
    const percents = simulateBattery(lit, stepMinutes, power)
    expect(summarizeBattery(percents, lit, stepMinutes, 1, power).state).toBe('discharging')
  })
})
