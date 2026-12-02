// Languages the app is translated into. No imports here, so settings can use it without a cycle.
// `ku` is Kurmanji (Northern Kurdish, Latin script).
export const SUPPORTED_LOCALES: string[] = ['en', 'de', 'es', 'fr', 'ar', 'ku']
export const DEFAULT_LOCALE = 'en'

// Written right to left; the layout is mirrored for these
export const RTL_LOCALES: string[] = ['ar']

// Each language in its own words, for the language switch
export const LOCALE_NAMES: Record<string, string> = {
  en: 'English',
  de: 'Deutsch',
  es: 'Español',
  fr: 'Français',
  ar: 'العربية',
  ku: 'Kurdî (Kurmancî)'
}

export function isRtl(locale: string) {
  return RTL_LOCALES.includes(locale)
}

// First supported language the browser asks for, e.g. "de-AT" -> "de"
export function detectLocale(languages: readonly string[] = globalThis.navigator?.languages ?? []) {
  const match = languages
    .map(tag => String(tag).toLowerCase().split('-')[0])
    .find(code => SUPPORTED_LOCALES.includes(code))
  return match ?? DEFAULT_LOCALE
}
