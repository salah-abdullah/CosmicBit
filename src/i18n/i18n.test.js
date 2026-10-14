import { describe, expect, it } from 'vitest'
import en from './locales/en'
import de from './locales/de'
import es from './locales/es'
import fr from './locales/fr'
import ar from './locales/ar'
import ku from './locales/ku'
import { SUPPORTED_LOCALES, detectLocale, isRtl } from './locales'

const TRANSLATIONS = { de, es, fr, ar, ku }

// { a: { b: 'x' } } -> [['a.b', 'x']]
function flatten(messages, prefix = '') {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'object' ? flatten(value, `${prefix}${key}.`) : [[`${prefix}${key}`, value]]
  )
}

// Distinct placeholders such as {name} in a message, sorted. Plural forms ("{n} hour | {n} hours")
// repeat them, and languages without plural forms use one form, so count each once.
function placeholders(message) {
  return [...new Set(message.match(/\{\w+\}/g) ?? [])].sort()
}

const english = new Map(flatten(en))

describe('translations', () => {
  it('cover every supported language', () => {
    expect(Object.keys(TRANSLATIONS).sort()).toEqual(SUPPORTED_LOCALES.filter(code => code !== 'en').sort())
  })

  it.each(Object.entries(TRANSLATIONS))('%s has exactly the English keys', (_code, messages) => {
    expect(flatten(messages).map(([key]) => key).sort()).toEqual([...english.keys()].sort())
  })

  it.each(Object.entries(TRANSLATIONS))('%s has no empty messages', (_code, messages) => {
    expect(flatten(messages).filter(([, value]) => !String(value).trim())).toEqual([])
  })

  it.each(Object.entries(TRANSLATIONS))('%s uses the same placeholders as English', (_code, messages) => {
    const mismatched = flatten(messages)
      .filter(([key, value]) => placeholders(value).join() !== placeholders(english.get(key)).join())
      .map(([key]) => key)
    expect(mismatched).toEqual([])
  })
})

describe('detectLocale', () => {
  it('picks the first supported browser language', () => {
    expect(detectLocale(['fr-CA', 'en-US'])).toBe('fr')
    expect(detectLocale(['ja-JP', 'ar-EG'])).toBe('ar')
    expect(detectLocale(['ku'])).toBe('ku')
  })

  it('falls back to English', () => {
    expect(detectLocale(['ja-JP'])).toBe('en')
    expect(detectLocale([])).toBe('en')
  })
})

describe('isRtl', () => {
  it('is true only for Arabic', () => {
    expect(isRtl('ar')).toBe(true)
    expect(isRtl('ku')).toBe(false)
    expect(isRtl('en')).toBe(false)
  })
})
