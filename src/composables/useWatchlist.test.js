import { beforeEach, describe, expect, it, vi } from 'vitest'

// useSettings is a module-level singleton, so each test imports fresh modules.
async function freshWatchlist() {
  localStorage.clear()
  vi.resetModules()
  const { useWatchlist } = await import('./useWatchlist')
  const { useSettings } = await import('./useSettings')
  // Start empty: the defaults include a few famous spacecraft
  useSettings().settings.watchlist = []
  return useWatchlist()
}

describe('useWatchlist', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('adds and removes ids', async () => {
    const { add, remove, isWatched, ids } = await freshWatchlist()
    expect(add('25544')).toBe(true)
    expect(isWatched('25544')).toBe(true)
    expect(ids.value).toEqual(['25544'])
    remove('25544')
    expect(ids.value).toEqual([])
  })

  it('ignores duplicates and empty ids', async () => {
    const { add, ids } = await freshWatchlist()
    add('25544')
    expect(add('25544')).toBe(false)
    expect(add(null)).toBe(false)
    expect(ids.value).toEqual(['25544'])
  })

  it('stops at the maximum size', async () => {
    const { add, isFull, ids, MAX_WATCHED } = await freshWatchlist()
    for (let i = 0; i < MAX_WATCHED; i++) add(String(i))
    expect(isFull.value).toBe(true)
    expect(add('extra')).toBe(false)
    expect(ids.value).toHaveLength(MAX_WATCHED)
  })

  it('toggles', async () => {
    const { toggle, isWatched } = await freshWatchlist()
    toggle('20580')
    expect(isWatched('20580')).toBe(true)
    toggle('20580')
    expect(isWatched('20580')).toBe(false)
  })
})
