const KM_PER_MILE = 1.609344

// `meters` -> "1234.56 km" or "767.12 mi"
export function formatDistance(meters, unit = 'km') {
  const km = meters / 1000
  return unit === 'miles'
    ? `${(km / KM_PER_MILE).toFixed(2)} mi`
    : `${km.toFixed(2)} km`
}

function toDms(value, positiveLabel, negativeLabel) {
  const abs = Math.abs(value)
  const degrees = Math.floor(abs)
  const minutesFloat = (abs - degrees) * 60
  const minutes = Math.floor(minutesFloat)
  const seconds = ((minutesFloat - minutes) * 60).toFixed(1)
  return `${degrees}° ${minutes}' ${seconds}" ${value >= 0 ? positiveLabel : negativeLabel}`
}

export function formatLongitude(degrees, format = 'Decimal') {
  return format === 'DMS' ? toDms(degrees, 'E', 'W') : `${degrees.toFixed(2)}°`
}

export function formatLatitude(degrees, format = 'Decimal') {
  return format === 'DMS' ? toDms(degrees, 'N', 'S') : `${degrees.toFixed(2)}°`
}
