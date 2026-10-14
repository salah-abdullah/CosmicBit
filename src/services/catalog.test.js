import { describe, expect, it } from 'vitest'
import { ALL_ORBITS, buildCatalogRow, filterCatalogRows, sortCatalogRows } from './catalog'
import { GEO, GPS, ISS, MOLNIYA } from '@/test/fixtures'

const withId = (sat, id) => ({ id, ...sat })
const NOW = Date.UTC(2024, 3, 15)

const rows = [
  buildCatalogRow(withId(ISS, '25544'), NOW),
  buildCatalogRow(withId(GEO, '41866'), NOW),
  buildCatalogRow(withId(GPS, '00002'), NOW),
  buildCatalogRow(withId(MOLNIYA, '00003'), NOW)
]
const broken = buildCatalogRow({ id: '99999', name: 'BROKEN', tleLine1: ISS.tleLine1, tleLine2: '2 garbage' }, NOW)

describe('buildCatalogRow', () => {
  it('derives the orbit class and table values from the TLE', () => {
    const [iss] = rows
    expect(iss.orbit).toBe('LEO')
    expect(iss.values.launch).toBe(1998)
    expect(iss.values.inclination).toBe(51.6416)
    expect(iss.values.revsPerDay).toBeCloseTo(15.72, 2)
  })

  it('uses null for values it cannot read', () => {
    expect(broken.orbit).toBeNull()
    expect(broken.values.perigee).toBeNull()
  })
})

describe('filterCatalogRows', () => {
  it('matches name, NORAD id and launch designator, ignoring case', () => {
    expect(filterCatalogRows(rows, { query: 'zarya' }).map(row => row.sat.id)).toEqual(['25544'])
    expect(filterCatalogRows(rows, { query: '41866' }).map(row => row.sat.id)).toEqual(['41866'])
    expect(filterCatalogRows(rows, { query: '1998-067a' }).map(row => row.sat.id)).toEqual(['25544'])
  })

  it('filters by orbit class', () => {
    expect(filterCatalogRows(rows, { orbit: 'GEO' }).map(row => row.orbit)).toEqual(['GEO'])
    expect(filterCatalogRows(rows, { orbit: ALL_ORBITS })).toHaveLength(rows.length)
  })
})

describe('sortCatalogRows', () => {
  const list = [...rows, broken]

  it('sorts by name both ways', () => {
    const names = sortCatalogRows(list, 'name').map(row => row.sat.name)
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)))
    expect(sortCatalogRows(list, 'name', true).map(row => row.sat.name)).toEqual([...names].reverse())
  })

  it('sorts numbers and keeps missing values at the bottom both ways', () => {
    const ascending = sortCatalogRows(list, 'period')
    const descending = sortCatalogRows(list, 'period', true)
    expect(ascending[0].orbit).toBe('LEO')
    expect(descending[0].orbit).toBe('GEO')
    expect(ascending.at(-1)).toBe(broken)
    expect(descending.at(-1)).toBe(broken)
  })

  it('does not change the input', () => {
    const before = [...list]
    sortCatalogRows(list, 'period', true)
    expect(list).toEqual(before)
  })
})
