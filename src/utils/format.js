const KM_PER_MILE = 1.609344

// `meters` -> "1234.56 km" or "767.12 mi"
export function formatDistance(meters, unit = 'km') {
  const km = meters / 1000
  return unit === 'miles'
    ? `${(km / KM_PER_MILE).toFixed(2)} mi`
    : `${km.toFixed(2)} km`
}

const TENTHS_PER_MINUTE = 600
const TENTHS_PER_DEGREE = 60 * TENTHS_PER_MINUTE

function toDms(value, positiveLabel, negativeLabel) {
  // Round once, in tenths of a second, so 59.96" carries into the minutes instead of showing as 60.0"
  const tenths = Math.round(Math.abs(value) * TENTHS_PER_DEGREE)
  const degrees = Math.floor(tenths / TENTHS_PER_DEGREE)
  const minutes = Math.floor((tenths % TENTHS_PER_DEGREE) / TENTHS_PER_MINUTE)
  const seconds = ((tenths % TENTHS_PER_MINUTE) / 10).toFixed(1)
  return `${degrees}° ${minutes}' ${seconds}" ${value >= 0 ? positiveLabel : negativeLabel}`
}

export function formatLongitude(degrees, format = 'Decimal') {
  return format === 'DMS' ? toDms(degrees, 'E', 'W') : `${degrees.toFixed(2)}°`
}

export function formatLatitude(degrees, format = 'Decimal') {
  return format === 'DMS' ? toDms(degrees, 'N', 'S') : `${degrees.toFixed(2)}°`
}

export const DASH = '—'
const METERS_PER_KM = 1000
const SECONDS_PER_HOUR = 3600
const HOURS_PER_DAY = 24

// Like formatDistance, but takes kilometres and shows a dash for missing values
export function formatDistanceKm(km, unit = 'km') {
  return km === null || km === undefined ? DASH : formatDistance(km * METERS_PER_KM, unit)
}

// `kmPerSecond` -> "27,580 km/h"
export function formatSpeed(kmPerSecond) {
  return `${(kmPerSecond * SECONDS_PER_HOUR).toLocaleString(undefined, { maximumFractionDigits: 0 })} km/h`
}

// Age of a TLE in days -> "5 h" or "12 d"
export function formatAge(days) {
  if (days === null || days === undefined) return DASH
  return days < 1 ? `${Math.round(days * HOURS_PER_DAY)} h` : `${Math.round(days)} d`
}

// Number with fixed decimals and an optional suffix, or a dash when missing
export function formatFixed(value, digits, suffix = '') {
  return value === null || value === undefined ? DASH : `${value.toFixed(digits)}${suffix}`
}
