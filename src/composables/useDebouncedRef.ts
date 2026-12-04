import { computed, ref, watch, onScopeDispose, toValue, type MaybeRefOrGetter, type Ref } from 'vue'

export const SEARCH_DEBOUNCE_MS = 250

// Follows `source` but only after it has stopped changing for `delayMs`. The first value is taken
// at once. Returns `{ debounced }`, a read-only view. Pending timers are cleared when the
// component (or effect scope) goes away.
export function useDebouncedRef<T>(
  source: MaybeRefOrGetter<T>,
  delayMs: MaybeRefOrGetter<number> = SEARCH_DEBOUNCE_MS
) {
  const state = ref() as Ref<T>
  let timeout: ReturnType<typeof setTimeout> | null = null
  let isFirstValue = true

  function cancel() {
    if (timeout !== null) clearTimeout(timeout)
    timeout = null
  }

  watch(
    () => toValue(source),
    value => {
      cancel()
      if (isFirstValue) {
        isFirstValue = false
        state.value = value
        return
      }
      timeout = setTimeout(() => {
        timeout = null
        state.value = value
      }, toValue(delayMs))
    },
    { immediate: true }
  )
  onScopeDispose(cancel)

  return { debounced: computed(() => state.value) }
}
