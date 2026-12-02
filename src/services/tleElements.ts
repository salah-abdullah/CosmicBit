// Every field of a two-line element set, for the satellite detail page.
// Column positions follow the NORAD TLE format (1-indexed in the spec, 0-indexed here).

const EARTH_RADIUS_KM = 6378.137
const MU_KM3_S2 = 398600.4418
const MINUTES_PER_DAY = 1440
const TLE_LINE_LENGTH = 69
const CHECKSUM_INDEX = 68

// "-11606-4" -> -0.11606e-4: an assumed leading decimal point and a signed exponent.
function parseImpliedExponent(field: string): number | null {
  const match = field.trim().match(/^([+-]?)(\d+)([+-]\d)$/)
  if (!match) return null
  const [, sign, digits = '', exponent = '0'] = match
  const value = parseFloat(`0.${digits}`) * 10 ** parseInt(exponent, 10)
  return sign === '-' ? -value : value
}

function parseNumber(field: string): number | null {
  const value = parseFloat(field)
  return Number.isFinite(value) ? value : null
}

// Mod-10 checksum: digits count as their value, '-' counts as 1, everything else as 0.
export function isChecksumValid(line: string) {
  if (line.length < TLE_LINE_LENGTH) return false
  let sum = 0
  for (const char of line.slice(0, CHECKSUM_INDEX)) {
    if (char >= '0' && char <= '9') sum += Number(char)
    else if (char === '-') sum += 1
  }
  return sum % 10 === Number(line[CHECKSUM_INDEX])
}

const CLASSIFICATIONS: Record<string, string> = { U: 'Unclassified', C: 'Classified', S: 'Secret' }

export function parseTleElements(tleLine1: string, tleLine2: string) {
  const meanMotion = parseNumber(tleLine2.slice(52, 63))
  const eccentricity = parseNumber(`0.${tleLine2.slice(26, 33).trim()}`)
  const periodMin = meanMotion ? MINUTES_PER_DAY / meanMotion : null
  // Kepler's third law from the period
  const semiMajorAxisKm = periodMin ? Math.cbrt(MU_KM3_S2 * ((periodMin * 60) / (2 * Math.PI)) ** 2) : null
  const classification = tleLine1[7] ?? ''

  return {
    classification: CLASSIFICATIONS[classification] ?? classification,
    inclination: parseNumber(tleLine2.slice(8, 16)),
    raan: parseNumber(tleLine2.slice(17, 25)),
    eccentricity,
    argOfPerigee: parseNumber(tleLine2.slice(34, 42)),
    meanAnomaly: parseNumber(tleLine2.slice(43, 51)),
    meanMotion,
    periodMin,
    semiMajorAxisKm,
    perigeeKm:
      semiMajorAxisKm && eccentricity !== null
        ? semiMajorAxisKm * (1 - eccentricity) - EARTH_RADIUS_KM
        : null,
    apogeeKm:
      semiMajorAxisKm && eccentricity !== null
        ? semiMajorAxisKm * (1 + eccentricity) - EARTH_RADIUS_KM
        : null,
    meanMotionDot: parseNumber(tleLine1.slice(33, 43)),
    meanMotionDdot: parseImpliedExponent(tleLine1.slice(44, 52)),
    bstar: parseImpliedExponent(tleLine1.slice(53, 61)),
    elementSet: parseNumber(tleLine1.slice(64, 68)),
    revolutionNumber: parseNumber(tleLine2.slice(63, 68)),
    isChecksumValid: isChecksumValid(tleLine1) && isChecksumValid(tleLine2)
  }
}
