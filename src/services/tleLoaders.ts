import type { TleSource } from '@/types'
import { isBackingOff, startBackoff, readCache, writeCache, BACKOFF_STATUSES } from '@/services/tleCache'
import { parseTleText } from '@/services/tle'
import { SOURCE_CELESTRAK_ACTIVE, SOURCE_CELESTRAK_STATIONS } from '@/services/tleSourceCelestrak'
import { SOURCE_SATNOGS } from '@/services/tleSourceSatnogs'

const FETCH_TIMEOUT_MS = 8000

// Hosts that already timed out or failed this session; later sources on them are skipped
// so a dead host doesn't make every page wait again.
export const unreachableHosts = new Set<string>()

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// `signal` lets the caller cancel the request; the timeout always applies on top of it.
export async function fetchResponse(url: string, signal?: AbortSignal) {
  const timeout = AbortSignal.timeout(FETCH_TIMEOUT_MS)
  const res = await fetch(url, { signal: signal ? AbortSignal.any([signal, timeout]) : timeout })
  if (!res.ok) {
    throw new HttpError(res.status, `${res.status} ${res.statusText}`)
  }
  return res
}

export const DATA_SOURCES = ['celestrak', 'satnogs']

// The preferred provider goes first; everything after it is a fallback, tried in order.
export function buildSources(provider: string): TleSource[] {
  return provider === 'satnogs'
    ? [SOURCE_SATNOGS, SOURCE_CELESTRAK_ACTIVE, SOURCE_CELESTRAK_STATIONS]
    : [SOURCE_CELESTRAK_ACTIVE, SOURCE_CELESTRAK_STATIONS, SOURCE_SATNOGS]
}

export async function loadSource({ key, loaders }: TleSource, signal?: AbortSignal) {
  const cached = readCache(key)
  if (cached) return cached

  for (const loader of loaders) {
    if (unreachableHosts.has(loader.host) || isBackingOff(loader.host)) continue
    try {
      const text = await loader.run(signal)
      if (parseTleText(text).length === 0) throw new Error('Response contained no TLE data')
      writeCache(key, text)
      return text
    } catch (error) {
      // A cancelled request says nothing about the host: don't mark it as down
      if (signal?.aborted) throw error
      unreachableHosts.add(loader.host)
      if (error instanceof HttpError && BACKOFF_STATUSES.includes(error.status)) startBackoff(loader.host)
      console.warn(`Failed to load satellite data from ${loader.label}:`, error)
    }
  }

  // Every loader failed: an expired copy is better than nothing.
  const stale = readCache(key, { allowStale: true })
  if (stale) return stale
  throw new Error(`No data available for ${key}`)
}
