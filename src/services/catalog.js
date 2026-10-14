// Rows for the satellite catalog table: values derived from the TLE, plus search and sort.
import { classifyOrbit, orbitElements, tleDetails } from '@/services/stats'

const MINUTES_PER_DAY = 1440
export const ALL_ORBITS = 'ALL'

export function buildCatalogRow(sat, now = Date.now()) {
  const elements = orbitElements(sat.tleLine2)
  const details = tleDetails(sat.tleLine1, now)
  return {
    sat,
    orbit: elements ? classifyOrbit(elements) : null,
    details,
    values: {
      launch: details.launchYear,
      perigee: elements?.perigeeKm ?? null,
      apogee: elements?.apogeeKm ?? null,
      period: elements?.periodMin ?? null,
      inclination: elements?.inclination ?? null,
      eccentricity: elements?.eccentricity ?? null,
      revsPerDay: elements ? MINUTES_PER_DAY / elements.periodMin : null,
      age: details.ageDays
    }
  }
}

// Rows in the chosen orbit class whose name, NORAD id or launch designator contains `query`
export function filterCatalogRows(rows, { query = '', orbit = ALL_ORBITS } = {}) {
  const needle = query.trim().toLowerCase()
  return rows.filter(row => {
    if (orbit !== ALL_ORBITS && row.orbit !== orbit) return false
    if (!needle) return true
    return (
      row.sat.name.toLowerCase().includes(needle) ||
      row.sat.id.includes(needle) ||
      row.details.designator.toLowerCase().includes(needle)
    )
  })
}

// `key` is 'name' or a key of `row.values`. Rows without a value stay at the bottom either way.
export function sortCatalogRows(rows, key, isDescending = false) {
  const direction = isDescending ? -1 : 1
  if (key === 'name') {
    return [...rows].sort((a, b) => direction * a.sat.name.localeCompare(b.sat.name))
  }
  const withValue = rows.filter(row => row.values[key] !== null)
  const without = rows.filter(row => row.values[key] === null)
  withValue.sort((a, b) => direction * (a.values[key] - b.values[key]))
  return [...withValue, ...without]
}
