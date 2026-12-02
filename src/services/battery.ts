// A deliberately simple battery model for a solar-powered satellite: the panels charge it in
// sunlight, the constant load drains it, and in Earth's shadow only the load is left.
// The sunlit/shadow timing is real (see sun.ts); the power figures are assumptions.

export interface PowerSettings {
  capacityWh: number
  loadW: number
  solarW: number
}

export const DEFAULT_POWER: PowerSettings = { capacityWh: 100, loadW: 50, solarW: 120 }

const MINUTES_PER_HOUR = 60
const FULL_PERCENT = 100

// Battery level in percent for each sample. `litFlags[i]` says whether the satellite is
// sunlit at sample i and `stepMinutes` is the time between samples. The first sample is the
// starting level, `startFraction` of the capacity.
export function simulateBattery(
  litFlags: boolean[],
  stepMinutes: number,
  power: PowerSettings = DEFAULT_POWER,
  startFraction = 1
): number[] {
  const { capacityWh, loadW, solarW } = power
  if (!(capacityWh > 0)) return litFlags.map(() => 0)

  const stepHours = stepMinutes / MINUTES_PER_HOUR
  let energyWh = Math.min(Math.max(startFraction, 0), 1) * capacityWh
  return litFlags.map((isLit, index) => {
    if (index > 0) {
      const netWatts = (isLit ? solarW : 0) - loadW
      energyWh = Math.min(Math.max(energyWh + netWatts * stepHours, 0), capacityWh)
    }
    return (energyWh / capacityWh) * FULL_PERCENT
  })
}

// The numbers shown next to the chart, read at sample `nowIndex`.
// state: 'charging' (sunlit and gaining), 'full' (sunlit and topped up) or 'discharging'.
// minutesToChange is the time until the satellite enters or leaves Earth's shadow, or null
// when that does not happen inside the sampled window.
export function summarizeBattery(
  percents: number[],
  litFlags: boolean[],
  stepMinutes: number,
  nowIndex: number,
  power: PowerSettings = DEFAULT_POWER
) {
  const isLitNow = litFlags[nowIndex] ?? false
  const percentNow = percents[nowIndex] ?? 0

  let changeIndex = nowIndex
  while (changeIndex < litFlags.length && litFlags[changeIndex] === isLitNow) changeIndex++

  let state: 'charging' | 'full' | 'discharging' = 'discharging'
  if (isLitNow && power.solarW > power.loadW) {
    state = percentNow >= FULL_PERCENT ? 'full' : 'charging'
  }

  return {
    isLitNow,
    state,
    percentNow,
    minPercent: Math.min(...percents),
    sunlitShare: litFlags.filter(Boolean).length / litFlags.length,
    minutesToChange: changeIndex < litFlags.length ? (changeIndex - nowIndex) * stepMinutes : null
  }
}
