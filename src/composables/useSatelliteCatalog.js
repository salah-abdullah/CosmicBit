import { ref, shallowRef } from 'vue'
import { loadSatellites } from '@/services/tle'

export const LOAD_ERROR_MESSAGE =
  'Unable to load satellite data at this time. Check your connection or pick another data source in Settings → Data.'
export const FALLBACK_MESSAGE =
  'Your selected data source is unavailable, so a smaller set of satellites from a backup source is shown. You can change the source in Settings → Data.'

// The catalog for one view. loadSatellites() shares one request and a cache, so every view can call this.
export function useSatelliteCatalog() {
  // shallowRef: thousands of entries that never mutate
  const satellites = shallowRef([])
  const source = ref('')
  const isLoading = ref(true)
  // Loading failed: nothing to show
  const errorMessage = ref('')
  // Loaded, but from a backup source
  const warningMessage = ref('')

  // Resolves once loading has finished, whether it worked or not
  const ready = loadSatellites()
    .then(result => {
      satellites.value = result.satellites
      source.value = result.source
      if (result.usedFallback) warningMessage.value = FALLBACK_MESSAGE
    })
    .catch(error => {
      console.error(error)
      errorMessage.value = LOAD_ERROR_MESSAGE
    })
    .finally(() => {
      isLoading.value = false
    })

  return { satellites, source, isLoading, errorMessage, warningMessage, ready }
}
