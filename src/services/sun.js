import { gstime } from 'satellite.js'

// Sun direction and Earth's shadow, used to mark where a satellite is sunlit (charging its
// batteries from its solar panels) or in eclipse (running on battery power).

const EARTH_RADIUS_KM = 6378.137
const UNIX_EPOCH_JULIAN_DATE = 2440587.5
const J2000_JULIAN_DATE = 2451545.0
const MS_PER_DAY = 86400000
const DEG_TO_RAD = Math.PI / 180
const MIN_TAN_DECLINATION = 1e-9

// Unit vector from the Earth's centre towards the Sun at `date`, in the Earth-centred inertial
// frame that satellite.js positions use. Low-precision formula from the Astronomical Almanac
// (about 0.01° between 1950 and 2050); the gap between TEME and mean-of-date axes is far
// below what the shadow test can notice.
export function sunDirection(date) {
  const days = date.getTime() / MS_PER_DAY + UNIX_EPOCH_JULIAN_DATE - J2000_JULIAN_DATE
  const meanLongitude = (280.46 + 0.9856474 * days) * DEG_TO_RAD
  const meanAnomaly = (357.528 + 0.9856003 * days) * DEG_TO_RAD
  const eclipticLongitude =
    meanLongitude + (1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) * DEG_TO_RAD
  const obliquity = (23.439 - 0.0000004 * days) * DEG_TO_RAD
  return {
    x: Math.cos(eclipticLongitude),
    y: Math.cos(obliquity) * Math.sin(eclipticLongitude),
    z: Math.sin(obliquity) * Math.sin(eclipticLongitude)
  }
}

// Point on the Earth's surface that has the Sun straight overhead, in degrees.
export function subsolarPoint(date) {
  const sun = sunDirection(date)
  const rightAscension = Math.atan2(sun.y, sun.x)
  const longitude = (rightAscension - gstime(date)) / DEG_TO_RAD
  return {
    lat: Math.asin(sun.z) / DEG_TO_RAD,
    lon: ((((longitude + 180) % 360) + 360) % 360) - 180
  }
}

// Latitude of the day/night boundary (the terminator) at `lonDegrees`, given the subsolar
// point. Where the Sun is exactly over the equator the boundary is a meridian, and the
// result is ±90° depending on the side.
export function terminatorLatitude(lonDegrees, subsolar) {
  const hourAngle = (lonDegrees - subsolar.lon) * DEG_TO_RAD
  const tanDeclination = Math.tan(subsolar.lat * DEG_TO_RAD)
  const safeTan = Math.abs(tanDeclination) < MIN_TAN_DECLINATION ? MIN_TAN_DECLINATION : tanDeclination
  return Math.atan(-Math.cos(hourAngle) / safeTan) / DEG_TO_RAD
}

// Cylindrical shadow model: a satellite (inertial position in km) is in eclipse when it is
// on the night side and closer to the Earth-Sun line than the Earth's radius. Ignoring the
// penumbra moves eclipse entry and exit by only a few seconds for low orbits.
export function isInEarthShadow(position, sun) {
  const along = position.x * sun.x + position.y * sun.y + position.z * sun.z
  if (along >= 0) return false
  const distanceSq = position.x ** 2 + position.y ** 2 + position.z ** 2
  return distanceSq - along ** 2 < EARTH_RADIUS_KM ** 2
}

export function isSunlit(position, date) {
  return !isInEarthShadow(position, sunDirection(date))
}

// Splits per-sample sunlit flags into runs of { isSunlit, start, end } (inclusive indices).
// Neighbouring runs share their boundary sample so lines drawn from them have no gaps.
export function sunlitRuns(flags) {
  const runs = []
  flags.forEach((isLit, index) => {
    const last = runs.at(-1)
    if (last) last.end = index
    if (last?.isSunlit !== isLit) runs.push({ isSunlit: isLit, start: index, end: index })
  })
  return runs
}
