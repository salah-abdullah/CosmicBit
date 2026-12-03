import { beforeEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'cosmicbit-settings'

// useSettings reads localStorage once at import time, so each test imports a fresh module.
async function loadWith(stored?: string) {
  localStorage.clear()
  if (stored !== undefined) localStorage.setItem(STORAGE_KEY, stored)
  vi.resetModules()
  const module = await import('./useSettings')
  return { ...module, settings: module.useSettings().settings }
}

describe('useSettings', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  it('uses the defaults when nothing is saved', async () => {
    const { settings, defaultSettings } = await loadWith()
    expect({ ...settings }).toEqual(defaultSettings)
  })

  it('merges saved values over the defaults', async () => {
    const { settings, defaultSettings } = await loadWith(JSON.stringify({ theme: 'dark' }))
    expect(settings.theme).toBe('dark')
    expect(settings.baseMap).toBe(defaultSettings.baseMap)
  })

  it('replaces a removed base map with the default', async () => {
    const { settings, defaultSettings } = await loadWith(JSON.stringify({ baseMap: 'Dark' }))
    expect(settings.baseMap).toBe(defaultSettings.baseMap)
  })

  it('keeps a base map that is still offered', async () => {
    const { settings } = await loadWith(JSON.stringify({ baseMap: 'Street' }))
    expect(settings.baseMap).toBe('Street')
  })

  it('drops unknown keys and unsupported languages', async () => {
    const { settings, defaultSettings } = await loadWith(JSON.stringify({ legacyOption: true, locale: 'xx' }))
    expect('legacyOption' in settings).toBe(false)
    expect(settings.locale).toBe(defaultSettings.locale)
  })

  it('falls back to the defaults when the saved JSON is corrupted', async () => {
    const { settings, defaultSettings } = await loadWith('{not json')
    expect({ ...settings }).toEqual(defaultSettings)
    expect(console.warn).toHaveBeenCalled()
  })

  it('rejects a watchlist that is not a list of strings', async () => {
    const { settings, defaultSettings } = await loadWith(JSON.stringify({ watchlist: [1, 2] }))
    expect(settings.watchlist).toEqual(defaultSettings.watchlist)
  })

  it('resets to the defaults without sharing the watchlist array', async () => {
    const { settings, defaultSettings, useSettings } = await loadWith(JSON.stringify({ theme: 'dark' }))
    useSettings().resetSettings()
    expect(settings.theme).toBe(defaultSettings.theme)
    expect(settings.watchlist).toEqual(defaultSettings.watchlist)
    expect(settings.watchlist).not.toBe(defaultSettings.watchlist)
  })
})
