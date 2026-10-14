import { createI18n } from 'vue-i18n'
import { useSettings } from '@/composables/useSettings'
import { DEFAULT_LOCALE } from '@/i18n/locales'
import en from '@/i18n/locales/en'
import de from '@/i18n/locales/de'
import es from '@/i18n/locales/es'
import fr from '@/i18n/locales/fr'
import ar from '@/i18n/locales/ar'
import ku from '@/i18n/locales/ku'

export const messages = { en, de, es, fr, ar, ku }

const { settings } = useSettings()

// Composition API mode; App.vue keeps `locale` in sync with settings.locale.
// Missing keys fall back to English.
export const i18n = createI18n({
  legacy: false,
  locale: settings.locale,
  fallbackLocale: DEFAULT_LOCALE,
  messages
})
