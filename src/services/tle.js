import { useSettings } from '@/composables/useSettings'
import { tleDetails } from '@/services/stats'
import { clearCache, } from '@/services/tleCache'
import { unreachableHosts, buildSources, loadSource } from '@/services/tleLoaders'

export { DATA_SOURCES, buildSources } from '@/services/tleLoaders'

const { settings } = useSettings()

const TLE_LINE_PATTERN = /^[12] [\d ]{5}/

const catalogNumber = line => line.slice(2, 7).trim()

function isTleBlock(name, tleLine1, tleLine2) {
  return (
    !TLE_LINE_PATTERN.test(name) &&
    tleLine1.startsWith('1 ') &&
    tleLine2.startsWith('2 ') &&
    catalogNumber(tleLine1) === catalogNumber(tleLine2)
  )
}

// Some feeds list a satellite more than once: SatNOGS keeps old element sets under
// temporary ids, so the ISS appears with a years-old TLE too. Keep the newest element set
// per catalog number, in the position of the first one.
function keepNewestPerSatellite(satellites) {
  const byId = new Map()
  for (const sat of satellites) {
    const kept = byId.get(sat.id)
    const epochMs = tleDetails(sat.tleLine1).epochMs ?? -Infinity
    if (!kept || epochMs > (tleDetails(kept.tleLine1).epochMs ?? -Infinity)) byId.set(sat.id, sat)
  }
  return [...byId.values()]
}

// Parses 3-line TLE blocks (name, line 1, line 2), skipping malformed entries and keeping
// only the newest element set of each satellite.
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

  return keepNewestPerSatellite(parsed)
}

// Drops cached TLE text and forgets failed hosts so the next load hits the network again.
export function clearTleCache() {
  unreachableHosts.clear()
  clearCache()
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
