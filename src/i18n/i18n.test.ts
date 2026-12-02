import { describe, expect, it } from 'vitest'
import en from './locales/en'
import de from './locales/de'
import es from './locales/es'
import fr from './locales/fr'
import ar from './locales/ar'
import ku from './locales/ku'
import { detectLocale } from './locales'

const TRANSLATIONS = { de, es, fr, ar, ku }

// { a: { b: 'x' } } -> [['a.b', 'x']]
type Messages = { [key: string]: string | Messages }

function flatten(messages: Messages, prefix = ''): [string, string][] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === 'object'
      ? flatten(value, `${prefix}${key}.`)
      : [[`${prefix}${key}`, value] as [string, string]]
  )
}

// Distinct placeholders such as {name} in a message, sorted. Plural forms ("{n} hour | {n} hours")
// repeat them, and languages without plural forms use one form, so count each once.
function placeholders(message: string) {
  return [...new Set(message.match(/\{\w+\}/g) ?? [])].sort()
}

const english = new Map(flatten(en))

describe('translations', () => {
  it.each(Object.entries(TRANSLATIONS))('%s has exactly the English keys', (_code, messages) => {
    expect(
      flatten(messages)
        .map(([key]) => key)
        .sort()
    ).toEqual([...english.keys()].sort())
  })

  it.each(Object.entries(TRANSLATIONS))('%s uses the same placeholders as English', (_code, messages) => {
    const mismatched = flatten(messages)
      .filter(([key, value]) => placeholders(value).join() !== placeholders(english.get(key) ?? '').join())
      .map(([key]) => key)
    expect(mismatched).toEqual([])
  })
})

describe('detectLocale', () => {
  it('picks the first supported browser language', () => {
    expect(detectLocale(['fr-CA', 'en-US'])).toBe('fr')
    expect(detectLocale(['ja-JP'])).toBe('en')
  })
})
