import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildSources, clearTleCache, loadSatellites, parseTleText } from './tle'
import { unreachableHosts } from './tleLoaders'
import { GEO, ISS, toTleText } from '@/test/fixtures'

// ISS with an older epoch (columns 19-32 of line 1), as SatNOGS lists it under a temporary id
const OLD_ISS = { ...ISS, tleLine1: ISS.tleLine1.slice(0, 18) + '07001.00000000' + ISS.tleLine1.slice(32) }

describe('parseTleText', () => {
  it('parses 3-line blocks and takes the id from the NORAD number', () => {
    const parsed = parseTleText(toTleText([ISS, GEO]))
    expect(parsed).toEqual([
      { id: '25544', ...ISS },
      { id: '41866', ...GEO }
    ])
  })

  it('handles CRLF line endings, blank lines and padding', () => {
    const text = `\r\n  ${ISS.name}  \r\n${ISS.tleLine1}\r\n\r\n${ISS.tleLine2}   \r\n`
    expect(parseTleText(text)).toEqual([{ id: '25544', ...ISS }])
  })

  it('skips a block with a missing line and recovers on the next one', () => {
    const text = [ISS.name, ISS.tleLine1, GEO.name, GEO.tleLine1, GEO.tleLine2].join('\n')
    expect(parseTleText(text)).toEqual([{ id: '41866', ...GEO }])
  })

  it('rejects mismatched lines and non-TLE text', () => {
    expect(parseTleText([ISS.name, ISS.tleLine1, GEO.tleLine2].join('\n'))).toEqual([])
    expect(parseTleText('<html>Service unavailable</html>')).toEqual([])
  })

  it('keeps only the newest element set of a satellite listed twice, in the first position', () => {
    expect(parseTleText(toTleText([OLD_ISS, GEO, ISS]))).toEqual([
      { id: '25544', ...ISS },
      { id: '41866', ...GEO }
    ])
    expect(parseTleText(toTleText([ISS, OLD_ISS]))).toEqual([{ id: '25544', ...ISS }])
  })
})

describe('loadSatellites backoff', () => {
  const celestrakCalls = () =>
    (vi.mocked(fetch).mock.calls as [unknown][]).filter(([url]) => String(url).includes('celestrak.org'))

  beforeEach(() => {
    localStorage.clear()
    clearTleCache()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    // CelesTrak blocks us; SatNOGS has the ISS
    vi.stubGlobal(
      'fetch',
      vi.fn(async url =>
        String(url).includes('celestrak.org')
          ? new Response('Forbidden', { status: 403, statusText: 'Forbidden' })
          : new Response(JSON.stringify([{ tle0: ISS.name, tle1: ISS.tleLine1, tle2: ISS.tleLine2 }]))
      )
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('stops asking a server that answered 403, even after a reload', async () => {
    const first = await loadSatellites(buildSources('celestrak'))
    expect(first.usedFallback).toBe(true)
    expect(celestrakCalls()).toHaveLength(1)

    // A reload forgets the session state and the TLE cache, but not the backoff
    clearTleCache()
    await loadSatellites(buildSources('celestrak'))
    expect(celestrakCalls()).toHaveLength(1)
  })

  it('asks the server again once the backoff has passed', async () => {
    await loadSatellites(buildSources('celestrak'))
    clearTleCache()
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 3 * 60 * 60 * 1000)
    await loadSatellites(buildSources('celestrak'))
    expect(celestrakCalls()).toHaveLength(2)
  })
})

describe('loadSatellites cancellation', () => {
  beforeEach(() => {
    localStorage.clear()
    clearTleCache()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    // A request that never answers and rejects when it is cancelled
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (url, { signal }) =>
          new Promise((resolve, reject) => {
            signal.addEventListener('abort', () => reject(signal.reason))
          })
      )
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('stops without trying the other sources or blaming the host', async () => {
    const controller = new AbortController()
    const request = loadSatellites(buildSources('celestrak'), { signal: controller.signal })
    controller.abort()

    await expect(request).rejects.toBeDefined()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(console.warn).not.toHaveBeenCalled()
    expect(unreachableHosts.size).toBe(0)
  })
})

describe('buildSources', () => {
  it('starts with the chosen provider and falls back to the rest', () => {
    const keys = (provider: string) => buildSources(provider).map(source => source.key)
    expect(keys('celestrak')).toEqual(['active', 'stations', 'satnogs'])
    expect(keys('satnogs')).toEqual(['satnogs', 'active', 'stations'])
  })
})
