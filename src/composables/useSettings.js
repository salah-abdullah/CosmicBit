import { reactive, watch } from 'vue'
import { SUPPORTED_LOCALES, detectLocale } from '@/i18n/locales'

const STORAGE_KEY = 'cosmicbit-settings'
const ORBIT_STYLES = ['passes', 'ring']
export const MAX_WATCHED = 12

export const defaultSettings = {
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
  // 'passes': previous, current and next orbit over the ground; 'ring': the closed orbit as seen from space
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

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...defaultSettings }
    const saved = JSON.parse(raw)
    // Keep only known keys so stale entries from older versions are dropped.
    const known = Object.fromEntries(
      Object.entries(saved).filter(([key]) => key in defaultSettings)
    )
    // Guard against a hand-edited or corrupted watchlist
    if (!Array.isArray(known.watchlist) || !known.watchlist.every(id => typeof id === 'string')) {
      delete known.watchlist
    }
    // Older versions saved an orbit style that no longer exists
    if (!ORBIT_STYLES.includes(known.orbitStyle)) delete known.orbitStyle
    if (!SUPPORTED_LOCALES.includes(known.locale)) delete known.locale
    return { ...defaultSettings, ...known }
  } catch (error) {
    console.warn('Could not load settings', error)
    return { ...defaultSettings }
  }
}

// Module-level singleton: every importer shares the same reactive object.
const settings = reactive(loadSettings())

watch(settings, () => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch (error) {
    console.warn('Could not save settings', error)
  }
}, { deep: true })

function resetSettings() {
  Object.assign(settings, defaultSettings, { watchlist: [...defaultSettings.watchlist] })
}

export function useSettings() {
  return { settings, resetSettings }
}
