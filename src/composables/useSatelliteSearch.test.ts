import { describe, it, expect, vi, afterEach } from 'vitest'
import { effectScope, nextTick } from 'vue'
import type { Satellite } from '@/types'
import { filterSatellites, useSatelliteSearch } from './useSatelliteSearch'
import { SEARCH_DEBOUNCE_MS } from './useDebouncedRef'

const tle = { tleLine1: '', tleLine2: '' }
const SATS: Satellite[] = [
  { id: '25544', name: 'ISS (ZARYA)', ...tle },
  { id: '43013', name: 'NOAA 20', ...tle },
  { id: '33591', name: 'NOAA 19', ...tle }
]

describe('filterSatellites', () => {
  it('returns everything for an empty query', () => {
    expect(filterSatellites(SATS, '  ')).toBe(SATS)
  })

  it('matches name (case-insensitive) and NORAD id', () => {
    expect(filterSatellites(SATS, 'noaa').map(s => s.id)).toEqual(['43013', '33591'])
    expect(filterSatellites(SATS, '2554').map(s => s.id)).toEqual(['25544'])
  })
})

describe('useSatelliteSearch', () => {
  afterEach(() => vi.useRealTimers())

  it('filters only after the debounce delay', async () => {
    vi.useFakeTimers()
    const scope = effectScope()
    const { searchText, items } = scope.run(() => useSatelliteSearch(SATS))!

    searchText.value = 'iss'
    await nextTick()
    expect(items.value).toHaveLength(3)

    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    expect(items.value.map(s => s.id)).toEqual(['25544'])
    scope.stop()
  })

  it('keeps the selected satellite in the list', async () => {
    vi.useFakeTimers()
    const scope = effectScope()
    const { searchText, items } = scope.run(() => useSatelliteSearch(SATS, '25544'))!

    searchText.value = 'noaa'
    await nextTick()
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    expect(items.value.map(s => s.id)).toEqual(['25544', '43013', '33591'])
    scope.stop()
  })
})
