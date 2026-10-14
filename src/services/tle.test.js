import { describe, expect, it } from 'vitest'
import { buildSources, parseTleText } from './tle'
import { GEO, ISS, toTleText } from '@/test/fixtures'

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
