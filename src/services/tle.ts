import type { Satellite, TleSource } from '@/types'
import { useSettings } from '@/composables/useSettings'
import { tleDetails } from '@/services/stats'
import { clearCache } from '@/services/tleCache'
import { unreachableHosts, buildSources, loadSource } from '@/services/tleLoaders'

export { DATA_SOURCES, buildSources } from '@/services/tleLoaders'

const { settings } = useSettings()

const TLE_LINE_PATTERN = /^[12] [\d ]{5}/

// Extracts the satellite catalog number from columns 3–7 of a TLE data line.
const catalogNumber = (line: string) => line.slice(2, 7).trim()

// Checks that three lines form a valid TLE block:
//
//   Line 0 (name)  — must NOT look like a data line (must not start with "1 " or "2 ")
//   Line 1         — must start with "1 "
//   Line 2         — must start with "2 "
//   Lines 1 & 2    — must share the same catalog number (columns 3–7)
//
// Any triplet that fails these checks is skipped before it reaches the propagator.
function isTleBlock(name: string, tleLine1: string, tleLine2: string) {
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
function keepNewestPerSatellite(satellites: Satellite[]): Satellite[] {
  const byId = new Map<string, Satellite>()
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
export function parseTleText(text: string): Satellite[] {
  const lines = text
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
  const parsed: Satellite[] = []

  for (let i = 0; i + 2 < lines.length;) {
    const [name, tleLine1, tleLine2] = lines.slice(i, i + 3) as [string, string, string]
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
export interface LoadResult {
  satellites: Satellite[]
  usedFallback: boolean
  source: string
}

async function loadFirstAvailable(sources: TleSource[], signal?: AbortSignal): Promise<LoadResult> {
  for (const [index, source] of sources.entries()) {
    try {
      const satellites = parseTleText(await loadSource(source, signal))
      if (satellites.length > 0) {
        return { satellites, usedFallback: index > 0, source: source.key }
      }
    } catch (error) {
      // Cancelled by the caller: stop instead of trying the next source
      if (signal?.aborted) throw error
      console.warn(`Failed to load satellite source ${source.key}:`, error)
    }
  }
  throw new Error('Unable to load satellite TLE data')
}

// Public entry point. Loads satellites from the first source that works,
// starting with the provider the user chose in Settings: a fresh localStorage copy is used
// before any network call. Returns { satellites, usedFallback, source }.
//
// Sharing one request between views and keeping the result in memory is the job of the
// query in useSatelliteCatalog(). Pass `signal` to cancel the request.
export function loadSatellites(
  sources: TleSource[] = buildSources(settings.dataSource),
  { signal }: { signal?: AbortSignal } = {}
) {
  return loadFirstAvailable(sources, signal)
}
