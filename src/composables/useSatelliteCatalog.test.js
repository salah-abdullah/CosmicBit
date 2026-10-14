import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadSatellites } from '@/services/tle'
import { FALLBACK_MESSAGE, LOAD_ERROR_MESSAGE, useSatelliteCatalog } from './useSatelliteCatalog'
import { ISS } from '@/test/fixtures'

vi.mock('@/services/tle', () => ({ loadSatellites: vi.fn() }))

const SATELLITES = [{ id: '25544', ...ISS }]

describe('useSatelliteCatalog', () => {
  beforeEach(() => {
    vi.mocked(loadSatellites).mockReset()
  })

  it('exposes the loaded satellites and source', async () => {
    vi.mocked(loadSatellites).mockResolvedValue({ satellites: SATELLITES, source: 'celestrak', usedFallback: false })
    const { satellites, source, isLoading, errorMessage, warningMessage, ready } = useSatelliteCatalog()
    expect(isLoading.value).toBe(true)
    await ready
    expect(isLoading.value).toBe(false)
    expect(satellites.value).toEqual(SATELLITES)
    expect(source.value).toBe('celestrak')
    expect(errorMessage.value).toBe('')
    expect(warningMessage.value).toBe('')
  })

  it('warns when a backup source was used', async () => {
    vi.mocked(loadSatellites).mockResolvedValue({ satellites: SATELLITES, source: 'satnogs', usedFallback: true })
    const { warningMessage, ready } = useSatelliteCatalog()
    await ready
    expect(warningMessage.value).toBe(FALLBACK_MESSAGE)
  })

  it('shows a friendly error when loading fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(loadSatellites).mockRejectedValue(new Error('network down'))
    const { satellites, isLoading, errorMessage, ready } = useSatelliteCatalog()
    await ready
    expect(isLoading.value).toBe(false)
    expect(satellites.value).toEqual([])
    expect(errorMessage.value).toBe(LOAD_ERROR_MESSAGE)
  })
})
