import { ref, watch, onScopeDispose, type Ref } from 'vue'

export const SEARCH_DEBOUNCE_MS = 250

// Follows `source` but only after it has stopped changing for `delayMs`.
// Pending timers are cleared when the component (or effect scope) goes away.
export function useDebouncedRef<T>(source: Ref<T>, delayMs = SEARCH_DEBOUNCE_MS) {
  const debounced = ref(source.value) as Ref<T>
  let timeout: ReturnType<typeof setTimeout> | null = null

  function cancel() {
    if (timeout !== null) clearTimeout(timeout)
    timeout = null
  }

  watch(source, value => {
    cancel()
    timeout = setTimeout(() => {
      timeout = null
      debounced.value = value
    }, delayMs)
  })
  onScopeDispose(cancel)

  return debounced
}
