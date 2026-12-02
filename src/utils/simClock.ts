// Simulation clock for the globe: starts at the real time and runs `speed` times as fast.
// Changing the speed keeps the current simulated time, so nothing jumps.
export function createSimClock(speed = 1, now: () => number = Date.now) {
  let baseRealMs = now()
  let baseSimMs = baseRealMs
  let currentSpeed = speed

  function nowMs() {
    return baseSimMs + (now() - baseRealMs) * currentSpeed
  }

  return {
    nowMs,
    setSpeed(nextSpeed: number) {
      if (!Number.isFinite(nextSpeed) || nextSpeed === currentSpeed) return
      baseSimMs = nowMs()
      baseRealMs = now()
      currentSpeed = nextSpeed
    }
  }
}
