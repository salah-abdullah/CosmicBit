import { computed, markRaw, watch } from 'vue'
import type { Satellite } from '@/types'
import { useQuery } from '@tanstack/vue-query'
import { loadSatellites } from '@/services/tle'
import { useSettings } from '@/composables/useSettings'
import { queryClient } from '@/plugins/queryClient'

// i18n keys for the messages, so they follow the app language
export const LOAD_ERROR_KEY = 'load.error'
export const FALLBACK_KEY = 'load.fallback'
export const CATALOG_QUERY_KEY = 'catalog'

const NO_SATELLITES: Satellite[] = []

// The catalog for one view. Every view asks for the same query key, so they share one request
// and one in-memory copy; changing the data source in Settings loads the new one.
export function useSatelliteCatalog() {
  const { settings } = useSettings()

  const query = useQuery(
    {
      queryKey: computed(() => [CATALOG_QUERY_KEY, settings.dataSource]),
      // `signal` is an AbortSignal created by TanStack Query for each run of this query.
      // Query aborts it when the run becomes obsolete (the key changed, e.g. the user switched
      // `dataSource` while loading, or no view uses the query any more). It is passed down to
      // `fetch`, so the download stops. An aborted run does not fall back to the next provider
      // and does not mark the host as down (see loadFirstAvailable / loadSource). Without it, a
      // stale request would keep downloading and could hit CelesTrak again, which blocks IPs
      // that download too often.
      queryFn: async ({ signal }) => {
        try {
          const result = await loadSatellites(undefined, { signal })
          // markRaw: thousands of entries that never mutate, so keep them out of deep reactivity
          return { ...result, satellites: markRaw(result.satellites) }
        } catch (error) {
          if (!signal.aborted) console.error(error)
          throw error
        }
      }
    },
    queryClient
  )

  const satellites = computed(() => query.data.value?.satellites ?? NO_SATELLITES)
  const source = computed(() => query.data.value?.source ?? '')
  // i18n key when loading failed: nothing to show
  const errorKey = computed(() => (query.isError.value ? LOAD_ERROR_KEY : ''))
  // i18n key when the data came from a backup source
  const warningKey = computed(() => (query.data.value?.usedFallback ? FALLBACK_KEY : ''))

  // Resolves once the first load has finished, whether it worked or not
  const ready = new Promise<void>(resolve => {
    watch(
      query.isPending,
      isPending => {
        if (!isPending) resolve()
      },
      { immediate: true, flush: 'sync' }
    )
  })

  return {
    satellites,
    source,
    isLoading: query.isPending,
    // True during any load, including a refresh that keeps the old data on screen
    isFetching: query.isFetching,
    errorKey,
    warningKey,
    ready
  }
}
