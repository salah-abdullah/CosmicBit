import { storeToRefs } from 'pinia'
import { pinia } from '@/stores/pinia'
import { useWatchlistStore } from '@/stores/watchlist'
import { MAX_WATCHED } from '@/stores/settings'

export function useWatchlist() {
  const store = useWatchlistStore(pinia)
  const { ids, isFull } = storeToRefs(store)
  const { isWatched, add, remove, toggle } = store
  return { ids, isFull, isWatched, add, remove, toggle, MAX_WATCHED }
}
