const TLE_SOURCES = [
  { url: 'https://celestrak.org/NORAD/elements/active.txt', key: 'active' },
  { url: 'https://celestrak.org/NORAD/elements/stations.txt', key: 'stations' }
]

const CACHE_PREFIX = 'cosmicbit-tle-'
const CACHE_TTL_MS = 2 * 60 * 60 * 1000

// Parses 3-line TLE blocks (name, line 1, line 2), skipping malformed entries.
export function parseTleText(text) {
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
  const parsed = []

  for (let i = 0; i + 2 < lines.length; ) {
    const [name, tleLine1, tleLine2] = lines.slice(i, i + 3)
    if (tleLine1.startsWith('1 ') && tleLine2.startsWith('2 ')) {
      const id = tleLine1.slice(2, 7).trim()
      parsed.push({ id, name, tleLine1, tleLine2 })
      i += 3
    } else {
      i += 1
    }
  }

  return parsed
}

function readCache(key) {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key)
    if (!raw) return null
    const { savedAt, text } = JSON.parse(raw)
    if (Date.now() - savedAt > CACHE_TTL_MS) return null
    return text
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

async function loadSource({ url, key }) {
  const cached = readCache(key)
  if (cached) return cached

  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`)
  const text = await res.text()
  writeCache(key, text)
  return text
}

// Loads satellites from the first source that works.
// `usedFallback` is true when the primary (active) feed was unavailable.
export async function loadSatellites(sources = TLE_SOURCES) {
  for (const [index, source] of sources.entries()) {
    try {
      const satellites = parseTleText(await loadSource(source))
      if (satellites.length > 0) {
        return { satellites, usedFallback: index > 0 }
      }
    } catch (error) {
      console.warn(`Failed to load satellite data from ${source.url}:`, error)
    }
  }
  throw new Error('Unable to load satellite TLE data')
}
