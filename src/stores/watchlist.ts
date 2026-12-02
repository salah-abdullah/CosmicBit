import { computed } from 'vue'
import { defineStore } from 'pinia'
import { useSettingsStore, MAX_WATCHED } from '@/stores/settings'

// NORAD ids on the saved watchlist (settings.watchlist, at most MAX_WATCHED)
export const useWatchlistStore = defineStore('watchlist', () => {
  const settingsStore = useSettingsStore()

  const ids = computed(() => settingsStore.settings.watchlist)
  const isFull = computed(() => ids.value.length >= MAX_WATCHED)

  function isWatched(id: string) {
    return ids.value.includes(id)
  }

  // Returns whether the id was added. The array is replaced so the settings watcher saves it.
  function add(id: string) {
    if (!id || isWatched(id) || isFull.value) return false
    settingsStore.settings.watchlist = [...ids.value, id]
    return true
  }

  function remove(id: string) {
    settingsStore.settings.watchlist = ids.value.filter(item => item !== id)
  }

  function toggle(id: string) {
    if (isWatched(id)) remove(id)
    else add(id)
  }

  return { ids, isFull, isWatched, add, remove, toggle }
})
