import { createI18n } from 'vue-i18n'
import { useSettings } from '@/composables/useSettings'
import { DEFAULT_LOCALE } from '@/i18n/locales'
import en from '@/i18n/locales/en'

type Messages = typeof en

// English is bundled because it is the source and the fallback. Every other language is its own
// chunk, fetched the first time it is needed.
const LOADERS: Record<string, () => Promise<{ default: Messages }>> = {
  de: () => import('@/i18n/locales/de'),
  es: () => import('@/i18n/locales/es'),
  fr: () => import('@/i18n/locales/fr'),
  ar: () => import('@/i18n/locales/ar'),
  ku: () => import('@/i18n/locales/ku')
}

const { settings } = useSettings()

// Composition API mode; App.vue keeps `locale` in sync with settings.locale.
// Missing keys fall back to English.
export const i18n = createI18n({
  legacy: false,
  locale: settings.locale,
  fallbackLocale: DEFAULT_LOCALE,
  messages: { en }
})

const loaded = new Set<string>([DEFAULT_LOCALE])

// Makes a language's messages available. Resolves false when the chunk cannot be fetched
// (offline, ...): the app then shows English instead of failing.
export async function loadLocale(code: string) {
  if (loaded.has(code)) return true
  const load = LOADERS[code]
  if (!load) return false
  try {
    i18n.global.setLocaleMessage(code, (await load()).default)
    loaded.add(code)
    return true
  } catch (error) {
    console.warn(`Could not load the "${code}" translations, showing English`, error)
    return false
  }
}
