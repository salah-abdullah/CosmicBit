import { beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope } from 'vue'
import type { Satellite } from '@/types'
import { loadSatellites } from '@/services/tle'
import { queryClient } from '@/plugins/queryClient'
import { FALLBACK_KEY, LOAD_ERROR_KEY, useSatelliteCatalog as useCatalog } from './useSatelliteCatalog'
import { ISS } from '@/test/fixtures'

vi.mock('@/services/tle', () => ({ loadSatellites: vi.fn() }))

const SATELLITES: Satellite[] = [{ id: '25544', ...ISS }]

// In the app a composable runs inside a component; an effect scope stands in for it here
const useSatelliteCatalog = () => effectScope().run(useCatalog)!

describe('useSatelliteCatalog', () => {
  beforeEach(() => {
    vi.mocked(loadSatellites).mockReset()
    // Each test starts without a cached catalog
    queryClient.clear()
  })

  it('exposes the loaded satellites and source', async () => {
    vi.mocked(loadSatellites).mockResolvedValue({
      satellites: SATELLITES,
      source: 'celestrak',
      usedFallback: false
    })
    const { satellites, source, isLoading, errorKey, warningKey, ready } = useSatelliteCatalog()
    expect(isLoading.value).toBe(true)
    await ready
    expect(isLoading.value).toBe(false)
    expect(satellites.value).toEqual(SATELLITES)
    expect(source.value).toBe('celestrak')
    expect(errorKey.value).toBe('')
    expect(warningKey.value).toBe('')
  })

  it('warns when a backup source was used', async () => {
    vi.mocked(loadSatellites).mockResolvedValue({
      satellites: SATELLITES,
      source: 'satnogs',
      usedFallback: true
    })
    const { warningKey, ready } = useSatelliteCatalog()
    await ready
    expect(warningKey.value).toBe(FALLBACK_KEY)
  })

  it('shows a friendly error when loading fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(loadSatellites).mockRejectedValue(new Error('network down'))
    const { satellites, isLoading, errorKey, ready } = useSatelliteCatalog()
    await ready
    expect(isLoading.value).toBe(false)
    expect(satellites.value).toEqual([])
    expect(errorKey.value).toBe(LOAD_ERROR_KEY)
  })

  it('shares one request between views', async () => {
    vi.mocked(loadSatellites).mockResolvedValue({
      satellites: SATELLITES,
      source: 'celestrak',
      usedFallback: false
    })
    const first = useSatelliteCatalog()
    const second = useSatelliteCatalog()
    await Promise.all([first.ready, second.ready])
    expect(loadSatellites).toHaveBeenCalledTimes(1)
    expect(second.satellites.value).toEqual(SATELLITES)
  })
})
