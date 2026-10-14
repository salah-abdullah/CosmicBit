import { afterEach, describe, expect, it } from 'vitest'
import {
  DASH,
  formatAge,
  formatCount,
  formatDistance,
  formatDistanceKm,
  formatFixed,
  formatLatitude,
  formatLongitude,
  formatSpeed,
  numberLocale
} from './format'

afterEach(() => {
  numberLocale.value = 'en'
})

describe('formatDistance', () => {
  it('formats meters as kilometers by default', () => {
    expect(formatDistance(1_234_560)).toBe('1,234.56 km')
  })

  it('formats meters as miles', () => {
    expect(formatDistance(1_609_344, 'miles')).toBe('1,000.00 mi')
  })
})

describe('formatLatitude / formatLongitude', () => {
  it('uses two decimals in Decimal format', () => {
    expect(formatLatitude(51.5074)).toBe('51.51°')
    expect(formatLongitude(-122.4194)).toBe('-122.42°')
  })

  it('uses hemisphere letters in DMS format', () => {
    expect(formatLatitude(51.5, 'DMS')).toBe('51° 30\' 0.0" N')
    expect(formatLatitude(-33.8688, 'DMS')).toBe('33° 52\' 7.7" S')
    expect(formatLongitude(-0.1275, 'DMS')).toBe('0° 7\' 39.0" W')
    expect(formatLongitude(151.2093, 'DMS')).toBe('151° 12\' 33.5" E')
  })

  it('carries rounded seconds into minutes and degrees', () => {
    // 10.99999° is 10° 59' 59.964", which rounds up to a whole 11°
    expect(formatLatitude(10.99999, 'DMS')).toBe('11° 0\' 0.0" N')
    expect(formatLongitude(-20.4999999, 'DMS')).toBe('20° 30\' 0.0" W')
  })
})

describe('formatDistanceKm', () => {
  it('takes kilometres', () => {
    expect(formatDistanceKm(408)).toBe('408.00 km')
    expect(formatDistanceKm(1609.344, 'miles')).toBe('1,000.00 mi')
  })

  it('shows a dash for missing values', () => {
    expect(formatDistanceKm(null)).toBe(DASH)
    expect(formatDistanceKm(undefined)).toBe(DASH)
  })
})

describe('formatSpeed', () => {
  it('converts km/s to whole km/h', () => {
    expect(formatSpeed(0.1)).toBe('360 km/h')
    expect(formatSpeed(0.25)).toBe('900 km/h')
  })
})

describe('formatAge', () => {
  it('uses hours under a day and days otherwise', () => {
    expect(formatAge(0.25)).toBe('6 h')
    expect(formatAge(3.4)).toBe('3 d')
  })

  it('shows a dash for missing values', () => {
    expect(formatAge(null)).toBe(DASH)
  })
})

describe('formatFixed', () => {
  it('formats with a suffix, or a dash when missing', () => {
    expect(formatFixed(51.64159, 2, '°')).toBe('51.64°')
    expect(formatFixed(null, 2)).toBe(DASH)
  })
})

describe('German number format', () => {
  it('uses a decimal comma and dot grouping', () => {
    numberLocale.value = 'de'
    expect(formatDistance(1_234_560)).toBe('1.234,56 km')
    expect(formatFixed(51.64159, 2, '°')).toBe('51,64°')
    expect(formatCount(12345)).toBe('12.345')
  })

  it('uses German units and compass letters', () => {
    numberLocale.value = 'de'
    expect(formatAge(0.25)).toBe('6 Std.')
    expect(formatAge(3.4)).toBe('3 Tg.')
    expect(formatLongitude(151.2093, 'DMS')).toBe('151° 12\' 33,5" O')
  })
})

describe('right-to-left languages', () => {
  it('keeps values with units left to right in Arabic', () => {
    numberLocale.value = 'ar'
    expect(formatDistance(541_680)).toBe('\u2066541.68 km\u2069')
    expect(formatFixed(95.8, 1, ' min')).toBe('\u206695.8 min\u2069')
  })
})
