import { ref, shallowRef } from 'vue'
import { loadSatellites } from '@/services/tle'

// i18n keys for the messages, so they follow the app language
export const LOAD_ERROR_KEY = 'load.error'
export const FALLBACK_KEY = 'load.fallback'

// The catalog for one view. loadSatellites() shares one request and a cache, so every view can call this.
export function useSatelliteCatalog() {
  // shallowRef: thousands of entries that never mutate
  const satellites = shallowRef([])
  const source = ref('')
  const isLoading = ref(true)
  // i18n key when loading failed: nothing to show
  const errorKey = ref('')
  // i18n key when the data came from a backup source
  const warningKey = ref('')

  // Resolves once loading has finished, whether it worked or not
  const ready = loadSatellites()
    .then(result => {
      satellites.value = result.satellites
      source.value = result.source
      if (result.usedFallback) warningKey.value = FALLBACK_KEY
    })
    .catch(error => {
      console.error(error)
      errorKey.value = LOAD_ERROR_KEY
    })
    .finally(() => {
      isLoading.value = false
    })

  return { satellites, source, isLoading, errorKey, warningKey, ready }
}
