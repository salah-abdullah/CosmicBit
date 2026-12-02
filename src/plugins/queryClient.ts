import { QueryClient } from '@tanstack/vue-query'

// CelesTrak updates every 2 hours and blocks IPs that download more often (see tleCache.js),
// so the catalog is never refetched on its own: no refetch on window focus or reconnect,
// and the in-memory copy lives as long as the localStorage copy.
export const CATALOG_STALE_MS = 2 * 60 * 60 * 1000

// One shared instance. main.js installs it on the app, and useSatelliteCatalog() passes it
// explicitly so the composable also works outside a component (tests).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: CATALOG_STALE_MS,
      gcTime: CATALOG_STALE_MS,
      // The fallback chain in tle.js is the retry
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false
    }
  }
})
