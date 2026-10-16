import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { buildSources, clearTleCache, loadSatellites, parseTleText } from './tle'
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

  it('drops an incomplete trailing block', () => {
    const text = toTleText([ISS]) + `\n${GEO.name}\n${GEO.tleLine1}`
    expect(parseTleText(text).map(sat => sat.id)).toEqual(['25544'])
  })

  it('rejects line 1 and line 2 from different satellites', () => {
    const text = [ISS.name, ISS.tleLine1, GEO.tleLine2].join('\n')
    expect(parseTleText(text)).toEqual([])
  })

  it('does not use a TLE line as the name of a name-less block', () => {
    // 2-line format (no name lines): the old parser named the second satellite after line 2 of the first
    const text = [ISS.tleLine1, ISS.tleLine2, GEO.tleLine1, GEO.tleLine2].join('\n')
    expect(parseTleText(text)).toEqual([])
  })

  it('returns an empty list for non-TLE text', () => {
    expect(parseTleText('<html>Service unavailable</html>')).toEqual([])
    expect(parseTleText('')).toEqual([])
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
  const celestrakCalls = () => fetch.mock.calls.filter(([url]) => String(url).includes('celestrak.org'))

  beforeEach(() => {
    localStorage.clear()
    clearTleCache()
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    // CelesTrak blocks us; every other source has the ISS
    vi.stubGlobal('fetch', vi.fn(async (url) => String(url).includes('celestrak.org')
      ? new Response('Forbidden', { status: 403, statusText: 'Forbidden' })
      : new Response(toTleText([ISS]))))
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

describe('buildSources', () => {
  const keys = provider => buildSources(provider).map(source => source.key)

  it('starts with CelesTrak and falls back to SatNOGS', () => {
    expect(keys('celestrak')).toEqual(['active', 'stations', 'satnogs', 'popular', 'amsat', 'iss'])
  })

  it('starts with SatNOGS when it is the chosen provider', () => {
    expect(keys('satnogs')).toEqual(['satnogs', 'active', 'stations', 'popular', 'amsat', 'iss'])
  })
})
