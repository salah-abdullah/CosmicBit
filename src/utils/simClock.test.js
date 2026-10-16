import { describe, expect, it } from 'vitest'
import { createSimClock } from './simClock'

function fakeNow(start = 1000) {
  let time = start
  const now = () => time
  now.advance = (ms) => { time += ms }
  return now
}

describe('createSimClock', () => {
  it('starts at the real time and runs at real speed by default', () => {
    const now = fakeNow()
    const clock = createSimClock(1, now)
    expect(clock.nowMs()).toBe(1000)
    now.advance(500)
    expect(clock.nowMs()).toBe(1500)
  })

  it('runs faster at a higher speed', () => {
    const now = fakeNow()
    const clock = createSimClock(10, now)
    now.advance(500)
    expect(clock.nowMs()).toBe(6000)
  })

  it('keeps the simulated time when the speed changes', () => {
    const now = fakeNow()
    const clock = createSimClock(10, now)
    now.advance(100)
    clock.setSpeed(1)
    expect(clock.nowMs()).toBe(2000)
    now.advance(100)
    expect(clock.nowMs()).toBe(2100)
  })

  it('ignores invalid speeds', () => {
    const now = fakeNow()
    const clock = createSimClock(2, now)
    clock.setSpeed(NaN)
    now.advance(100)
    expect(clock.nowMs()).toBe(1200)
  })
})
