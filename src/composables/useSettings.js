import { pinia } from '@/stores/pinia'
import { useSettingsStore } from '@/stores/settings'

export { defaultSettings, MAX_WATCHED } from '@/stores/settings'

// Passing the pinia instance lets modules that load before the app is mounted
// (services/tle.js, i18n) use the store too.
export function useSettings() {
  const store = useSettingsStore(pinia)
  return { settings: store.settings, resetSettings: store.resetSettings }
}
