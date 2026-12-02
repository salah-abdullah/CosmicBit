import type { OrbitClass, OrbitElements, Satellite, TleDetails } from '@/types'

// Orbit statistics derived from TLE line 2 alone (no propagation needed).
// Line 2 columns: inclination 9-16, eccentricity 27-33, mean motion 53-63 (revs/day).

const MU_KM3_S2 = 398600.4418
const EARTH_RADIUS_KM = 6378.137
const MINUTES_PER_DAY = 1440
const LEO_MAX_PERIOD_MIN = 128
const GEO_PERIOD_MIN = 1436
const GEO_PERIOD_TOLERANCE_MIN = 60
const HEO_MIN_ECCENTRICITY = 0.25
const TOP_CONSTELLATIONS = 6
const LAUNCH_YEARS_SHOWN = 15
const STALE_TLE_DAYS = 30

// Mean-altitude bands (km) for the altitude histogram; `max` is exclusive.
export const ALTITUDE_BANDS = [
  { label: '<400', max: 400 },
  { label: '400–600', max: 600 },
  { label: '600–800', max: 800 },
  { label: '800–1.2k', max: 1200 },
  { label: '1.2–2k', max: 2000 },
  { label: '2–20k', max: 20000 },
  { label: '20–36.5k', max: 36500 },
  { label: '>36.5k', max: Infinity }
]

// Display order and colors; names are translated under `orbit.<key>` in src/i18n/locales
export const ORBIT_CLASSES = [
  { key: 'LEO', color: '#4fc3f7' },
  { key: 'MEO', color: '#81c784' },
  { key: 'GEO', color: '#ffb74d' },
  { key: 'HEO', color: '#ba68c8' }
]

export const UNKNOWN_ORBIT_COLOR = '#9e9e9e'

export function orbitColor(orbitClass: string | null | undefined) {
  return ORBIT_CLASSES.find(cls => cls.key === orbitClass)?.color ?? UNKNOWN_ORBIT_COLOR
}

// Orbital period in minutes from a satellite.js satrec (`no` is mean motion in radians per minute).
export function orbitPeriodMinutes(satrec: { no: number } | null | undefined): number | null {
  return satrec && satrec.no > 0 ? (2 * Math.PI) / satrec.no : null
}

export function orbitElements(tleLine2: string): OrbitElements | null {
  const inclination = parseFloat(tleLine2.slice(8, 16))
  const eccentricity = parseFloat(`0.${tleLine2.slice(26, 33).trim()}`)
  const meanMotion = parseFloat(tleLine2.slice(52, 63))
  if (![inclination, eccentricity, meanMotion].every(Number.isFinite) || meanMotion <= 0) {
    return null
  }

  const periodMin = MINUTES_PER_DAY / meanMotion
  const semiMajorAxisKm = Math.cbrt(MU_KM3_S2 * ((periodMin * 60) / (2 * Math.PI)) ** 2)
  return {
    inclination,
    eccentricity,
    periodMin,
    perigeeKm: semiMajorAxisKm * (1 - eccentricity) - EARTH_RADIUS_KM,
    apogeeKm: semiMajorAxisKm * (1 + eccentricity) - EARTH_RADIUS_KM
  }
}

const TLE_EPOCH_PIVOT_YEAR = 57 // two-digit years below 57 are 20xx, otherwise 19xx
const MS_PER_DAY = 86_400_000

// Launch year, international designator and element-set age from TLE line 1.
// Line 1 columns: designator 10-17 (YYNNNPPP), epoch year 19-20, epoch day-of-year 21-32.
export function tleDetails(tleLine1: string, now = Date.now()): TleDetails {
  const designator = tleLine1.slice(9, 17).trim()
  const launchYY = parseInt(designator.slice(0, 2), 10)
  const epochYY = parseInt(tleLine1.slice(18, 20), 10)
  const epochDay = parseFloat(tleLine1.slice(20, 32))

  const toFullYear = (yy: number) => (yy < TLE_EPOCH_PIVOT_YEAR ? 2000 + yy : 1900 + yy)
  const epochMs =
    Number.isFinite(epochYY) && Number.isFinite(epochDay)
      ? Date.UTC(toFullYear(epochYY), 0, 1) + (epochDay - 1) * MS_PER_DAY
      : null

  return {
    launchYear: Number.isFinite(launchYY) ? toFullYear(launchYY) : null,
    designator: Number.isFinite(launchYY) ? `${toFullYear(launchYY)}-${designator.slice(2)}` : '',
    epochMs,
    ageDays: epochMs === null ? null : Math.max(0, (now - epochMs) / MS_PER_DAY)
  }
}

export function classifyOrbit({
  eccentricity,
  periodMin
}: Pick<OrbitElements, 'eccentricity' | 'periodMin'>): OrbitClass {
  if (eccentricity > HEO_MIN_ECCENTRICITY) return 'HEO'
  if (Math.abs(periodMin - GEO_PERIOD_MIN) < GEO_PERIOD_TOLERANCE_MIN) return 'GEO'
  return periodMin < LEO_MAX_PERIOD_MIN ? 'LEO' : 'MEO'
}

// Orbit class straight from TLE line 2, or null when the line can't be read
export function orbitClassOf(tleLine2: string): OrbitClass | null {
  const elements = orbitElements(tleLine2)
  return elements ? classifyOrbit(elements) : null
}

// "STARLINK-1234" -> "STARLINK", "COSMOS 2251" -> "COSMOS"
function constellationOf(name: string) {
  return (name.split(/[\s\-(]/)[0] ?? '').toUpperCase()
}

export function analyzeSatellites(satellites: Pick<Satellite, 'name' | 'tleLine1' | 'tleLine2'>[]) {
  const classCounts = Object.fromEntries(ORBIT_CLASSES.map(({ key }) => [key, 0])) as Record<
    OrbitClass,
    number
  >
  const constellations = new Map<string, number>()
  let altitudeSum = 0
  let analyzed = 0
  let highest: { name: string; apogeeKm: number } | null = null
  let fastest: { name: string; periodMin: number } | null = null
  const now = Date.now()
  const currentYear = new Date(now).getUTCFullYear()
  const altitudeBands = ALTITUDE_BANDS.map(({ label }) => ({ label, value: 0 }))
  const launchCounts = new Map<number, number>()
  const ages: number[] = []

  for (const sat of satellites) {
    const details = tleDetails(sat.tleLine1, now)
    if (details.launchYear !== null) {
      launchCounts.set(details.launchYear, (launchCounts.get(details.launchYear) ?? 0) + 1)
    }
    if (details.ageDays !== null) ages.push(details.ageDays)

    const elements = orbitElements(sat.tleLine2)
    if (!elements) continue

    analyzed++
    classCounts[classifyOrbit(elements)]++
    const meanAltitudeKm = (elements.perigeeKm + elements.apogeeKm) / 2
    altitudeSum += meanAltitudeKm
    const band = altitudeBands[ALTITUDE_BANDS.findIndex(b => meanAltitudeKm < b.max)]
    if (band) band.value++

    if (!highest || elements.apogeeKm > highest.apogeeKm) {
      highest = { name: sat.name, apogeeKm: elements.apogeeKm }
    }
    if (!fastest || elements.periodMin < fastest.periodMin) {
      fastest = { name: sat.name, periodMin: elements.periodMin }
    }

    const group = constellationOf(sat.name)
    constellations.set(group, (constellations.get(group) ?? 0) + 1)
  }

  ages.sort((a, b) => a - b)
  const launchYears = [...launchCounts.keys()]
  const launchesByYear = Array.from({ length: LAUNCH_YEARS_SHOWN }, (_, i) => {
    const year = currentYear - (LAUNCH_YEARS_SHOWN - 1) + i
    return { label: `'${String(year).slice(2)}`, title: String(year), value: launchCounts.get(year) ?? 0 }
  })

  return {
    altitudeBands,
    launchesByYear,
    oldestLaunchYear: launchYears.length ? Math.min(...launchYears) : null,
    newestLaunchYear: launchYears.length ? Math.max(...launchYears) : null,
    medianTleAgeDays: ages.length ? (ages[Math.floor(ages.length / 2)] ?? null) : null,
    staleShare: ages.length ? ages.filter(age => age > STALE_TLE_DAYS).length / ages.length : 0,
    total: satellites.length,
    analyzed,
    classCounts,
    averageAltitudeKm: analyzed ? altitudeSum / analyzed : 0,
    highest,
    fastest,
    topConstellations: [...constellations.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, TOP_CONSTELLATIONS)
      .map(([name, count]) => ({ name, count }))
  }
}
