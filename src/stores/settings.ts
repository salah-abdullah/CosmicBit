import { reactive, watch } from 'vue'
import { defineStore } from 'pinia'
import type { Settings } from '@/types'
import { SUPPORTED_LOCALES, detectLocale } from '@/i18n/locales'

const STORAGE_KEY = 'cosmicbit-settings'
const ORBIT_STYLES = ['passes']
export const BASE_MAPS = ['Satellite', 'Street']
export const MAX_WATCHED = 12

export const defaultSettings: Settings = {
  // App language; starts with the browser's language when it is supported
  locale: detectLocale(),
  theme: 'light',
  baseMap: 'Satellite',
  showAtmosphere: true,
  showGrid: false,
  distanceUnit: 'km',
  coordinateFormat: 'Decimal',
  showOrbits: true,
  // Shade the night side of the globe
  enableLighting: true,
  showStars: true,
  showSun: true,
  imageryBrightness: 1,
  orbitColor: 'Yellow',
  orbitWidth: 4,
  orbitStyle: 'passes',
  // Colour the parts of the orbit where the satellite is in Earth's shadow
  showSunlight: true,
  // Globe page: draw every satellite in the catalog as a point
  showCatalog: true,
  pointSize: 14,
  showLabel: true,
  timeSpeed: 1,
  renderQuality: 'High',
  showFps: false,
  dataSource: 'celestrak',
  // NORAD ids pinned on the dashboard. Always replace the array, never mutate it.
  watchlist: ['25544', '20580', '48274', '33591']
}

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaultSettings }
    const saved = JSON.parse(raw)
    // Keep only known keys so stale entries from older versions are dropped.
    const known: Partial<Settings> = Object.fromEntries(
      Object.entries(saved).filter(([key]) => key in defaultSettings)
    )
    // Guard against a hand-edited or corrupted watchlist
    if (!Array.isArray(known.watchlist) || !known.watchlist.every(id => typeof id === 'string')) {
      delete known.watchlist
    }
    // Older versions saved an orbit style that no longer exists
    if (!ORBIT_STYLES.includes(known.orbitStyle as string)) delete known.orbitStyle
    // Older versions offered base maps that are no longer available
    if (!BASE_MAPS.includes(known.baseMap as string)) delete known.baseMap
    if (!SUPPORTED_LOCALES.includes(known.locale as string)) delete known.locale
    return { ...defaultSettings, ...known }
  } catch (error) {
    console.warn('Could not load settings', error)
    return { ...defaultSettings }
  }
}

// User settings, saved to localStorage on every change (including the theme)
export const useSettingsStore = defineStore('settings', () => {
  const settings = reactive(loadSettings())

  watch(
    settings,
    () => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
      } catch (error) {
        console.warn('Could not save settings', error)
      }
    },
    { deep: true }
  )

  function resetSettings() {
    Object.assign(settings, defaultSettings, { watchlist: [...defaultSettings.watchlist] })
  }

  return { settings, resetSettings }
})
