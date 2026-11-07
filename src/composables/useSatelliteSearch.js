import { ref, computed, toValue } from 'vue'
import { useDebouncedRef } from '@/composables/useDebouncedRef'

// Matches the name or NORAD id, case-insensitive. An empty query keeps everything.
export function filterSatellites(satellites, query) {
  const needle = (query ?? '').trim().toLowerCase()
  if (!needle) return satellites
  return satellites.filter(sat => sat.name.toLowerCase().includes(needle) || sat.id.includes(needle))
}

// Debounced filtering for a v-autocomplete. Bind `searchText` to `v-model:search`, `items` to
// `:items`, and add `no-filter` so Vuetify does not filter the whole catalog on every keystroke.
// The selected satellite always stays in `items`, otherwise the field would show its raw id.
export function useSatelliteSearch(satellites, selectedId = '') {
  const searchText = ref('')
  const debouncedText = useDebouncedRef(searchText)

  const items = computed(() => {
    const all = toValue(satellites)
    const matches = filterSatellites(all, debouncedText.value)
    const id = toValue(selectedId)
    if (!id || matches.some(sat => sat.id === id)) return matches
    const selected = all.find(sat => sat.id === id)
    return selected ? [selected, ...matches] : matches
  })

  return { searchText, items }
}
