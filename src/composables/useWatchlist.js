import { computed } from 'vue'
import { useSettings, MAX_WATCHED } from '@/composables/useSettings'

// Add and remove NORAD ids on the saved watchlist (settings.watchlist, at most MAX_WATCHED)
export function useWatchlist() {
  const { settings } = useSettings()

  const ids = computed(() => settings.watchlist)
  const isFull = computed(() => settings.watchlist.length >= MAX_WATCHED)

  function isWatched(id) {
    return settings.watchlist.includes(id)
  }

  // Returns whether the id was added. The array is replaced so the settings watcher saves it.
  function add(id) {
    if (!id || isWatched(id) || isFull.value) return false
    settings.watchlist = [...settings.watchlist, id]
    return true
  }

  function remove(id) {
    settings.watchlist = settings.watchlist.filter(item => item !== id)
  }

  function toggle(id) {
    if (isWatched(id)) remove(id)
    else add(id)
  }

  return { ids, isFull, isWatched, add, remove, toggle, MAX_WATCHED }
}
