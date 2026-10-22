import { useSettings } from '@/composables/useSettings'
import { tleDetails } from '@/services/stats'
import { clearCache } from '@/services/tleCache'
import { unreachableHosts, buildSources, loadSource } from '@/services/tleLoaders'

export { DATA_SOURCES, buildSources } from '@/services/tleLoaders'

const { settings } = useSettings()

const TLE_LINE_PATTERN = /^[12] [\d ]{5}/

// Extracts the satellite catalog number from columns 3–7 of a TLE data line.
const catalogNumber = line => line.slice(2, 7).trim()

// Checks that three lines form a valid TLE block:
//
//   Line 0 (name)  — must NOT look like a data line (must not start with "1 " or "2 ")
//   Line 1         — must start with "1 "
//   Line 2         — must start with "2 "
//   Lines 1 & 2    — must share the same catalog number (columns 3–7)
//
// Any triplet that fails these checks is skipped before it reaches the propagator.
function isTleBlock(name, tleLine1, tleLine2) {
  return (
    !TLE_LINE_PATTERN.test(name) &&
    tleLine1.startsWith('1 ') &&
    tleLine2.startsWith('2 ') &&
    catalogNumber(tleLine1) === catalogNumber(tleLine2)
  )
}

// Some data feeds list the same satellite more than once with different TLEs.
// For example, SatNOGS keeps old element sets under temporary IDs,
// so the ISS can appear with both a current and a years-old TLE.
// This function keeps only the newest element set per catalog number,
// preserving the position of the first occurrence in the list.
function keepNewestPerSatellite(satellites) {
  const byId = new Map()
  for (const sat of satellites) {
    const kept = byId.get(sat.id)
    const epochMs = tleDetails(sat.tleLine1).epochMs ?? -Infinity
    if (!kept || epochMs > (tleDetails(kept.tleLine1).epochMs ?? -Infinity)) byId.set(sat.id, sat)
  }
  return [...byId.values()]
}

// Converts raw TLE text into an array of satellite objects: { id, name, tleLine1, tleLine2 }.
// Reads the text three lines at a time (name + line 1 + line 2).
// Malformed or mismatched blocks are skipped; duplicates are resolved to the newest TLE.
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

// Clears the localStorage cache and resets the in-memory failed-host list
// so the next call to loadSatellites() fetches fresh data from the network.
export function clearTleCache() {
  unreachableHosts.clear()
  clearCache()
}

// Tries each source in order and returns the first one that yields satellites.
// Sets usedFallback = true when the preferred source was skipped or failed.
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

// Multiple views (Home, Globe, Satellites) call loadSatellites() at the same time on startup.
// inFlight ensures they all share one request instead of each firing their own fetch.
// Resolution order on each call:
//
//   1. localStorage hit  → return cached text instantly, no network call
//   2. inFlight hit      → a fetch is already running, return its promise
//   3. neither           → start a new fetch, save the result to localStorage,
//                          then remove it from inFlight when done
//
// The map is keyed by the joined source list so views using different providers
// never accidentally share a request.
const inFlight = new Map()

// Public entry point. Loads satellites from the first source that works,
// starting with the provider the user chose in Settings.
// Returns { satellites, usedFallback, source }.
export function loadSatellites(sources = buildSources(settings.dataSource)) {
  const cacheKey = sources.map(source => source.key).join('|')
  if (!inFlight.has(cacheKey)) {
    const request = loadFirstAvailable(sources).finally(() => inFlight.delete(cacheKey))
    inFlight.set(cacheKey, request)
  }
  return inFlight.get(cacheKey)
}
