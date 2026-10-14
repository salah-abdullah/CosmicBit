import { useSettings } from '@/composables/useSettings'

const { settings } = useSettings()

const CACHE_PREFIX ='cosmicbit-tle-'
const CACHE_TTL_MS = 2 * 60 * 60 * 1000
const FETCH_TIMEOUT_MS = 8000

const CELESTRAK = 'https://celestrak.org/NORAD/elements'
// In dev, Vite proxies these hosts (see vite.config.js), which avoids CORS and network quirks.
const CELESTRAK_BASES = import.meta.env.DEV ? ['/celestrak/NORAD/elements', CELESTRAK] : [CELESTRAK]

const TLE_API = 'https://tle.ivanstanojevic.me/api/tle/'
const TLE_API_PAGES = 5
const TLE_API_PAGE_SIZE = 100

// Hosts that already timed out or failed this session; later sources on them are skipped
// so a dead host doesn't make every page wait again.
const unreachableHosts = new Set()

async function fetchResponse(url, accept) {
  const res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: accept })
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  return res
}

// A loader returns TLE text. `host` groups loaders that depend on the same server.
function textLoader(host, url) {
  return {
    host,
    label: url,
    run: async () => (await fetchResponse(url)).text()
  }
}

// Community TLE API (CORS enabled): the most popular satellites, converted to TLE text.
function apiLoader() {
  return {
    host: 'tle-api',
    label: TLE_API,
    run: async () => {
      const pages = await Promise.all(
        Array.from({ length: TLE_API_PAGES }, async (_, index) => {
          const query = `page-size=${TLE_API_PAGE_SIZE}&page=${index + 1}&sort=popularity&sort-dir=desc`
          const res = await fetchResponse(`${TLE_API}?${query}`)
          return (await res.json()).member ?? []
        })
      )
      return pages
        .flat()
        .map(({ name, line1, line2 }) => `${name}\n${line1}\n${line2}`)
        .join('\n')
    }
  }
}

// SatNOGS DB (open data, ~1,700 satellites). It sends no CORS headers, so browsers
// can only reach it through the dev proxy; in production the request fails and we fall back.
const SATNOGS_URL = import.meta.env.DEV
  ? '/satnogs/api/tle/?format=json'
  : 'https://db.satnogs.org/api/tle/?format=json'

function satnogsLoader() {
  return {
    host: 'satnogs',
    label: SATNOGS_URL,
    run: async () => {
      const items = await (await fetchResponse(SATNOGS_URL)).json()
      if (!Array.isArray(items)) throw new Error('Unexpected SatNOGS response')
      return items
        .filter(item => typeof item?.tle1 === 'string' && typeof item?.tle2 === 'string')
        .map(item => {
          // SatNOGS prefixes some names with the TLE "0 " title marker.
          const name = String(item.tle0 ?? item.norad_cat_id).replace(/^0\s+/, '')
          return `${name}\n${item.tle1}\n${item.tle2}`
        })
        .join('\n')
    }
  }
}

const SOURCE_CELESTRAK_ACTIVE = {
  key: 'active',
  loaders: CELESTRAK_BASES.map(base => textLoader('celestrak', `${base}/active.txt`))
}
const SOURCE_CELESTRAK_STATIONS = {
  key: 'stations',
  loaders: [
    ...CELESTRAK_BASES.map(base => textLoader('celestrak', `${base}/stations.txt`)),
    textLoader('celestrak', `${CELESTRAK}/gp.php?GROUP=stations&FORMAT=tle`)
  ]
}
const SOURCE_SATNOGS = { key: 'satnogs', loaders: [satnogsLoader()] }
const SOURCE_POPULAR = { key: 'popular', loaders: [apiLoader()] }
const SOURCE_AMSAT = {
  key: 'amsat',
  loaders: import.meta.env.DEV ? [textLoader('amsat', '/amsat/tle/current/nasabare.txt')] : []
}
const SOURCE_ISS = { key: 'iss', loaders: [textLoader('ariss', 'https://live.ariss.org/iss.txt')] }

export const DATA_SOURCES = ['celestrak', 'satnogs']

// Friendly provider names for the UI, keyed by source key.
export const SOURCE_LABELS = {
  active: 'CelesTrak',
  stations: 'CelesTrak (stations only)',
  satnogs: 'SatNOGS',
  popular: 'Community TLE API',
  amsat: 'AMSAT',
  iss: 'ARISS (ISS only)'
}

// The preferred provider goes first; everything after it is a fallback, tried in order.
export function buildSources(provider) {
  const rest = [SOURCE_POPULAR, SOURCE_AMSAT, SOURCE_ISS]
  return provider === 'satnogs'
    ? [SOURCE_SATNOGS, SOURCE_CELESTRAK_ACTIVE, SOURCE_CELESTRAK_STATIONS, ...rest]
    : [SOURCE_CELESTRAK_ACTIVE, SOURCE_CELESTRAK_STATIONS, SOURCE_SATNOGS, ...rest]
}

// Drops cached TLE text and forgets failed hosts so the next load hits the network again.
export function clearTleCache() {
  unreachableHosts.clear()
  try {
    Object.keys(localStorage)
      .filter(key => key.startsWith(CACHE_PREFIX))
      .forEach(key => localStorage.removeItem(key))
  } catch (error) {
    console.warn('Could not clear TLE cache', error)
  }
}

const TLE_LINE_PATTERN = /^[12] [\d ]{5}/

// Catalog number (columns 3-7), shared by line 1 and line 2 of the same satellite.
const catalogNumber = line => line.slice(2, 7).trim()

function isTleBlock(name, tleLine1, tleLine2) {
  return (
    !TLE_LINE_PATTERN.test(name) &&
    tleLine1.startsWith('1 ') &&
    tleLine2.startsWith('2 ') &&
    catalogNumber(tleLine1) === catalogNumber(tleLine2)
  )
}

// Parses 3-line TLE blocks (name, line 1, line 2), skipping malformed entries.
export function parseTleText(text) {
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
  const parsed = []

  for (let i = 0; i + 2 < lines.length; ) {
    const [name, tleLine1, tleLine2] = lines.slice(i, i + 3)
    if (isTleBlock(name, tleLine1, tleLine2)) {
      parsed.push({ id: catalogNumber(tleLine1), name, tleLine1, tleLine2 })
      i += 3
    } else {
      i += 1
    }
  }

  return parsed
}

// Returns cached text; expired entries only count when `allowStale` is set.
function readCache(key, { allowStale = false } = {}) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    if (!raw) return null
    const { savedAt, text } = JSON.parse(raw)
    if (!allowStale && Date.now() - savedAt > CACHE_TTL_MS) return null
    return typeof text === 'string' ? text : null
  } catch {
    return null
  }
}

function writeCache(key, text) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ savedAt: Date.now(), text }))
  } catch (error) {
    // Quota exceeded or storage unavailable; caching is best-effort.
    console.warn('Could not cache TLE data', error)
  }
}

async function loadSource({ key, loaders }) {
  const cached = readCache(key)
  if (cached) return cached

  for (const loader of loaders) {
    if (unreachableHosts.has(loader.host)) continue
    try {
      const text = await loader.run()
      if (parseTleText(text).length === 0) throw new Error('Response contained no TLE data')
      writeCache(key, text)
      return text
    } catch (error) {
      unreachableHosts.add(loader.host)
      console.warn(`Failed to load satellite data from ${loader.label}:`, error)
    }
  }

  // Every loader failed: an expired copy is better than nothing.
  const stale = readCache(key, { allowStale: true })
  if (stale) return stale
  throw new Error(`No data available for ${key}`)
}

async function loadFirstAvailable(sources) {
  for (const [index, source] of sources.entries()) {
    try {
      const satellites = parseTleText(await loadSource(source))
      if (satellites.length > 0) {
        return { satellites, usedFallback: index > 0, source: source.key }
      }
    } catch (error) {
      console.warn(`Failed to load satellite source ${source.key}:`, error)
    }
  }
  throw new Error('Unable to load satellite TLE data')
}

// Home, Globe and Satellites all load on startup; share one request.
const inFlight = new Map()

// Loads satellites from the first source that works, starting with the provider chosen in Settings.
// `usedFallback` is true when that provider was unavailable.
export function loadSatellites(sources = buildSources(settings.dataSource)) {
  const cacheKey = sources.map(source => source.key).join('|')
  if (!inFlight.has(cacheKey)) {
    const request = loadFirstAvailable(sources).finally(() => inFlight.delete(cacheKey))
    inFlight.set(cacheKey, request)
  }
  return inFlight.get(cacheKey)
}
