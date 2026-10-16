import { beforeEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'cosmicbit-settings'

// useSettings reads localStorage once at import time, so each test imports a fresh module.
async function loadWith(stored) {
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
    expect(settings.orbitColor).toBe(defaultSettings.orbitColor)
  })

  it('drops unknown keys', async () => {
    const { settings } = await loadWith(JSON.stringify({ theme: 'dark', legacyOption: true }))
    expect('legacyOption' in settings).toBe(false)
  })

  it('keeps a saved language and drops an unsupported one', async () => {
    const saved = await loadWith(JSON.stringify({ locale: 'ku' }))
    expect(saved.settings.locale).toBe('ku')
    const unsupported = await loadWith(JSON.stringify({ locale: 'xx' }))
    expect(unsupported.settings.locale).toBe(unsupported.defaultSettings.locale)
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

  it('rejects an orbit style that no longer exists', async () => {
    const { settings, defaultSettings } = await loadWith(JSON.stringify({ orbitStyle: 'spiral' }))
    expect(settings.orbitStyle).toBe(defaultSettings.orbitStyle)
  })

  it('resets to the defaults without sharing the watchlist array', async () => {
    const { settings, defaultSettings, useSettings } = await loadWith(JSON.stringify({ theme: 'dark' }))
    useSettings().resetSettings()
    expect(settings.theme).toBe(defaultSettings.theme)
    expect(settings.watchlist).toEqual(defaultSettings.watchlist)
    expect(settings.watchlist).not.toBe(defaultSettings.watchlist)
  })
})
