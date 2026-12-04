import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import { SEARCH_DEBOUNCE_MS, useDebouncedRef } from './useDebouncedRef'

describe('useDebouncedRef', () => {
  afterEach(() => vi.useRealTimers())

  it('takes the first value at once and later ones after the delay', async () => {
    vi.useFakeTimers()
    const source = ref('a')
    const { debounced } = effectScope().run(() => useDebouncedRef(source))!
    expect(debounced.value).toBe('a')

    source.value = 'b'
    await nextTick()
    expect(debounced.value).toBe('a')
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    expect(debounced.value).toBe('b')
  })

  it('accepts a getter and a ref for the delay', async () => {
    vi.useFakeTimers()
    const source = ref(1)
    const delay = ref(100)
    const { debounced } = effectScope().run(() => useDebouncedRef(() => source.value * 2, delay))!

    source.value = 5
    await nextTick()
    vi.advanceTimersByTime(99)
    expect(debounced.value).toBe(2)
    vi.advanceTimersByTime(1)
    expect(debounced.value).toBe(10)
  })

  it('drops the pending update when its scope stops', async () => {
    vi.useFakeTimers()
    const source = ref('a')
    const scope = effectScope()
    const { debounced } = scope.run(() => useDebouncedRef(source))!

    source.value = 'b'
    await nextTick()
    scope.stop()
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS)
    expect(debounced.value).toBe('a')
  })
})
