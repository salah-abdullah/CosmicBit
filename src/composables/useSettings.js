import { reactive, watch } from 'vue'

const STORAGE_KEY = 'cosmicbit-settings'

export const defaultSettings = {
  theme: 'light',
  baseMap: 'Satellite',
  showAtmosphere: true,
  showGrid: false,
  distanceUnit: 'km',
  coordinateFormat: 'Decimal',
  showOrbits: true,
  sceneMode: '3D',
  enableLighting: false,
  showStars: true,
  showSunMoon: true,
  imageryBrightness: 1,
  orbitColor: 'Yellow',
  orbitWidth: 4,
  orbitMinutes: 100,
  pointSize: 14,
  showLabel: true,
  timeSpeed: 1,
  renderQuality: 'High',
  showFps: false,
  dataSource: 'celestrak'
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
  Object.assign(settings, defaultSettings)
}

export function useSettings() {
  return { settings, resetSettings }
}
