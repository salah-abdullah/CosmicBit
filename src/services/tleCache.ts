const CACHE_PREFIX = 'cosmicbit-tle-'
const CACHE_TTL_MS = 2 * 60 * 60 * 1000

const BACKOFF_PREFIX = 'cosmicbit-backoff-'
const BACKOFF_MS = 2 * 60 * 60 * 1000
export const BACKOFF_STATUSES = [403, 429]

export function isBackingOff(host: string) {
  try {
    const until = Number(localStorage.getItem(BACKOFF_PREFIX + host))
    return Number.isFinite(until) && Date.now() < until
  } catch {
    return false
  }
}

export function startBackoff(host: string) {
  try {
    localStorage.setItem(BACKOFF_PREFIX + host, String(Date.now() + BACKOFF_MS))
  } catch (error) {
    console.warn('Could not save backoff for', host, error)
  }
}

export function readCache(key: string, { allowStale = false }: { allowStale?: boolean } = {}) {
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

export function writeCache(key: string, text: string) {
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ savedAt: Date.now(), text }))
  } catch (error) {
    console.warn('Could not cache TLE data', error)
  }
}

export function clearCache() {
  try {
    Object.keys(localStorage)
      .filter(key => key.startsWith(CACHE_PREFIX))
      .forEach(key => localStorage.removeItem(key))
  } catch (error) {
    console.warn('Could not clear TLE cache', error)
  }
}
