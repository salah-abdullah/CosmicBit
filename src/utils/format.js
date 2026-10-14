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
