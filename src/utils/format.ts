import { ref } from 'vue'
import { isRtl } from '@/i18n/locales'

export const DASH = '—'
const KM_PER_MILE = 1.609344
const METERS_PER_KM = 1000
const SECONDS_PER_HOUR = 3600
const HOURS_PER_DAY = 24

// Language for numbers ("1,234.5" vs "1.234,5"). A ref, so computed values that format
// numbers update when App.vue changes it to follow settings.locale.
export const numberLocale = ref('en')

// Short units and compass letters that differ between languages
type UnitLabels = Record<'hour' | 'day' | 'east' | 'west' | 'north' | 'south', string>

const UNITS: Record<string, UnitLabels> = {
  en: { hour: 'h', day: 'd', east: 'E', west: 'W', north: 'N', south: 'S' },
  de: { hour: 'Std.', day: 'Tg.', east: 'O', west: 'W', north: 'N', south: 'S' },
  es: { hour: 'h', day: 'd', east: 'E', west: 'O', north: 'N', south: 'S' },
  fr: { hour: 'h', day: 'j', east: 'E', west: 'O', north: 'N', south: 'S' },
  // Arabic and Kurmanji have no common one-letter compass abbreviations, so use the words
  ar: { hour: 'ساعة', day: 'يوم', east: 'شرقًا', west: 'غربًا', north: 'شمالًا', south: 'جنوبًا' },
  ku: { hour: 'saet', day: 'roj', east: 'Rojhilat', west: 'Rojava', north: 'Bakur', south: 'Başûr' }
}

function units() {
  return UNITS[numberLocale.value] ?? UNITS.en!
}

// Unicode left-to-right isolate. In right-to-left text "541.68 km" would otherwise be shown as
// "km 541.68"; the marks are invisible and only added for right-to-left languages.
const LRI = '\u2066'
const PDI = '\u2069'

function keepLtr(text: string) {
  return isRtl(numberLocale.value) ? `${LRI}${text}${PDI}` : text
}

const numberFormats = new Map<string, Intl.NumberFormat>()

// Number with exactly `digits` decimals in the current language
export function formatNumber(value: number, digits = 0) {
  const key = `${numberLocale.value}:${digits}`
  if (!numberFormats.has(key)) {
    numberFormats.set(
      key,
      new Intl.NumberFormat(numberLocale.value, {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits
      })
    )
  }
  return numberFormats.get(key)!.format(value)
}

// `meters` -> "1,234.56 km" or "767.12 mi"
export function formatDistance(meters: number, unit = 'km') {
  const km = meters / METERS_PER_KM
  return keepLtr(unit === 'miles' ? `${formatNumber(km / KM_PER_MILE, 2)} mi` : `${formatNumber(km, 2)} km`)
}

const TENTHS_PER_MINUTE = 600
const TENTHS_PER_DEGREE = 60 * TENTHS_PER_MINUTE

function toDms(value: number, positiveLabel: string, negativeLabel: string) {
  // Round once, in tenths of a second, so 59.96" carries into the minutes instead of showing as 60.0"
  const tenths = Math.round(Math.abs(value) * TENTHS_PER_DEGREE)
  const degrees = Math.floor(tenths / TENTHS_PER_DEGREE)
  const minutes = Math.floor((tenths % TENTHS_PER_DEGREE) / TENTHS_PER_MINUTE)
  const seconds = formatNumber((tenths % TENTHS_PER_MINUTE) / 10, 1)
  return `${degrees}° ${minutes}' ${seconds}" ${value >= 0 ? positiveLabel : negativeLabel}`
}

export function formatLongitude(degrees: number, format = 'Decimal') {
  const { east, west } = units()
  return keepLtr(format === 'DMS' ? toDms(degrees, east, west) : `${formatNumber(degrees, 2)}°`)
}

export function formatLatitude(degrees: number, format = 'Decimal') {
  const { north, south } = units()
  return keepLtr(format === 'DMS' ? toDms(degrees, north, south) : `${formatNumber(degrees, 2)}°`)
}

// Like formatDistance, but takes kilometres and shows a dash for missing values
export function formatDistanceKm(km: number | null | undefined, unit = 'km') {
  return km === null || km === undefined ? DASH : formatDistance(km * METERS_PER_KM, unit)
}

// `kmPerSecond` -> "27,580 km/h"
export function formatSpeed(kmPerSecond: number) {
  return keepLtr(`${formatNumber(kmPerSecond * SECONDS_PER_HOUR)} km/h`)
}

// Age of a TLE in days -> "5 h" or "12 d" ("5 Std." or "12 Tg." in German)
export function formatAge(days: number | null | undefined) {
  if (days === null || days === undefined) return DASH
  const { hour, day } = units()
  return days < 1 ? `${Math.round(days * HOURS_PER_DAY)} ${hour}` : `${Math.round(days)} ${day}`
}

// Number with fixed decimals and an optional suffix, or a dash when missing
export function formatFixed(value: number | null | undefined, digits: number, suffix = '') {
  return value === null || value === undefined ? DASH : keepLtr(`${formatNumber(value, digits)}${suffix}`)
}

// Whole number with thousands separators, e.g. a satellite count
export function formatCount(value: number) {
  return formatNumber(value)
}
