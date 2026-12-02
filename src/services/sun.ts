import { gstime } from 'satellite.js'
import type { Vec3 } from '@/types'

/**
 * Solar geometry and Earth-shadow utilities.
 *
 * All positions and direction vectors are expressed in the Earth-Centred Inertial (ECI)
 * frame that satellite.js uses (specifically TEME), so they can be compared directly with
 * propagated satellite positions without any extra transformation.
 *
 * Exports (roughly in dependency order):
 *   sunDirectionECI        – unit vector from Earth's centre toward the Sun
 *   subsolarPoint          – geographic point on Earth directly below the Sun
 *   terminatorLatitude     – latitude of the day/night boundary at a given longitude
 *   isInEarthShadow        – cylindrical shadow test (position + pre-computed sun vector)
 *   isSunlit               – convenience wrapper (position + date)
 *   groupSunlitRuns        – segment an array of sunlit flags into contiguous runs
 */

// ─── Constants ───────────────────────────────────────────────────────────────

const EARTH_RADIUS_KM = 6378.137

// Used to convert a JavaScript Date (Unix ms) to a Julian Date for the solar formula.
const UNIX_EPOCH_JULIAN_DATE = 2440587.5
// J2000.0 epoch — the reference point used by the low-precision solar formula below.
const J2000_JULIAN_DATE = 2451545.0

const MS_PER_DAY = 86400000
const DEG_TO_RAD = Math.PI / 180

// Guard against division by zero when the Sun is exactly over the equator (declination ≈ 0).
const MIN_TAN_DECLINATION = 1e-9

// ─── Sun direction ────────────────────────────────────────────────────────────

/**
 * Returns a unit vector from Earth's centre toward the Sun, expressed in ECI coordinates.
 *
 * Uses the low-precision solar position formula from the Astronomical Almanac, which is
 * accurate to about 0.01° between 1950 and 2050.  The small difference between the TEME
 * and mean-of-date equatorial planes is well below the precision needed for shadow tests.
 *
 * @param {Date} date
 * @returns {{ x: number, y: number, z: number }}  Unit vector in ECI (dimensionless).
 */
export function sunDirectionECI(date: Date): Vec3 {
  // Days since J2000.0
  const days = date.getTime() / MS_PER_DAY + UNIX_EPOCH_JULIAN_DATE - J2000_JULIAN_DATE

  // Geometric mean longitude and mean anomaly of the Sun (ecliptic frame).
  const meanLongitude = (280.46 + 0.9856474 * days) * DEG_TO_RAD
  const meanAnomaly = (357.528 + 0.9856003 * days) * DEG_TO_RAD

  // Apparent ecliptic longitude, corrected for the equation of centre.
  const eclipticLongitude =
    meanLongitude + (1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) * DEG_TO_RAD

  // Mean obliquity of the ecliptic (the tilt between Earth's equator and the ecliptic plane).
  const obliquity = (23.439 - 0.0000004 * days) * DEG_TO_RAD

  // Rotate from ecliptic to equatorial (ECI) coordinates.
  return {
    x: Math.cos(eclipticLongitude),
    y: Math.cos(obliquity) * Math.sin(eclipticLongitude),
    z: Math.sin(obliquity) * Math.sin(eclipticLongitude)
  }
}

// ─── Ground geometry ──────────────────────────────────────────────────────────

/**
 * Returns the geographic point on Earth's surface that has the Sun directly overhead
 * (the subsolar point), in degrees.
 *
 * Converts the ECI sun vector to geographic coordinates by accounting for Earth's
 * rotation via Greenwich Sidereal Time (GST).
 *
 * @param {Date} date
 * @returns {{ lat: number, lon: number }}  Latitude and longitude in degrees (−90/+90, −180/+180).
 */
export function subsolarPoint(date: Date) {
  const sun = sunDirectionECI(date)
  const rightAscension = Math.atan2(sun.y, sun.x)

  // Subtract GST to convert from the inertial right ascension to Earth-fixed longitude.
  const longitude = (rightAscension - gstime(date)) / DEG_TO_RAD

  return {
    lat: Math.asin(sun.z) / DEG_TO_RAD,
    // Normalise to [−180, +180].
    lon: ((((longitude + 180) % 360) + 360) % 360) - 180
  }
}

/**
 * Returns the latitude of the day/night terminator at a given longitude.
 *
 * The terminator is the great circle where solar elevation is exactly zero.  At any
 * longitude, exactly one latitude on that meridian lies on the terminator; this function
 * finds it given the current subsolar point.
 *
 * When the Sun is over the equator (solstice declination ≈ 0) the terminator degenerates
 * into a meridian, and the result is clamped to ±90° to avoid division by zero.
 *
 * @param {number} lonDegrees   Target longitude in degrees.
 * @param {{ lat: number, lon: number }} subsolar  Current subsolar point (from `subsolarPoint`).
 * @returns {number}  Terminator latitude in degrees.
 */
export function terminatorLatitude(lonDegrees: number, subsolar: { lat: number; lon: number }) {
  const hourAngle = (lonDegrees - subsolar.lon) * DEG_TO_RAD
  const tanDeclination = Math.tan(subsolar.lat * DEG_TO_RAD)
  const safeTan = Math.abs(tanDeclination) < MIN_TAN_DECLINATION ? MIN_TAN_DECLINATION : tanDeclination
  return Math.atan(-Math.cos(hourAngle) / safeTan) / DEG_TO_RAD
}

// ─── Shadow / eclipse tests ───────────────────────────────────────────────────

/**
 * Returns true when a satellite is inside Earth's cylindrical shadow (i.e. in eclipse).
 *
 * The cylinder extends infinitely away from the Sun along the Earth–Sun axis and has a
 * radius equal to Earth's mean radius.  Ignoring the penumbra shifts eclipse entry/exit
 * by only a few seconds for typical low-Earth orbits, which is acceptable for solar-power
 * and orbit-colouring use cases.
 *
 * @param {{ x: number, y: number, z: number }} position  Satellite position in ECI (km).
 * @param {{ x: number, y: number, z: number }} sun        Sun unit vector in ECI (from `sunDirectionECI`).
 * @returns {boolean}
 */
export function isInEarthShadow(position: Vec3, sun: Vec3) {
  // Project the satellite position onto the Earth–Sun axis.
  // A negative value means the satellite is on the night side of Earth.
  const along = position.x * sun.x + position.y * sun.y + position.z * sun.z
  if (along >= 0) return false // Sunward hemisphere — definitely lit.

  // Perpendicular distance squared from the Earth–Sun axis.
  const distanceSq = position.x ** 2 + position.y ** 2 + position.z ** 2
  return distanceSq - along ** 2 < EARTH_RADIUS_KM ** 2
}

/**
 * Returns true when the satellite at `position` is in direct sunlight at `date`.
 *
 * Convenience wrapper that computes the sun vector internally; prefer `isInEarthShadow`
 * directly when the sun vector is already available (e.g. in a tight propagation loop).
 *
 * @param {{ x: number, y: number, z: number }} position  Satellite ECI position (km).
 * @param {Date} date
 * @returns {boolean}
 */
export function isSunlit(position: Vec3, date: Date) {
  return !isInEarthShadow(position, sunDirectionECI(date))
}

// ─── Run-length encoding ──────────────────────────────────────────────────────

/**
 * Groups an array of per-sample sunlit flags into contiguous runs.
 *
 * Each run covers a range of sample indices that share the same sunlit state.
 * Neighbouring runs intentionally share their boundary index so that line segments
 * drawn from consecutive runs meet without a gap.
 *
 * @param {boolean[]} flags  One entry per sampled point, true = sunlit.
 * @returns {{ isSunlit: boolean, start: number, end: number }[]}
 *   Ordered array of runs; `start` and `end` are inclusive indices into `flags`.
 */
export function groupSunlitRuns(flags: boolean[]) {
  const runs: { isSunlit: boolean; start: number; end: number }[] = []
  flags.forEach((isLit: boolean, index: number) => {
    const last = runs.at(-1)
    if (last) last.end = index
    if (last?.isSunlit !== isLit) runs.push({ isSunlit: isLit, start: index, end: index })
  })
  return runs
}
