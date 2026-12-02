// CelesTrak is a public satellite tracking site run by Dr. T.S. Kelso.
// We fetch TLE data from their GP (General Perturbations) API as plain text.
//
// How it works:
//   1. We send a GET request to gp.php with a GROUP (e.g. "active") and FORMAT=tle.
//   2. CelesTrak responds with a plain-text file of 3-line TLE blocks, one satellite per block.
//   3. We cache the response for 2 hours (CelesTrak updates on that schedule and blocks
//      IPs that download more often than that).
//
// Two groups are used:
//   - active  → ~10,000 satellites currently in orbit
//   - stations → space stations (ISS, Tiangong, …) as a smaller fallback
//
// CelesTrak sends CORS headers, so browsers can call it directly with no proxy.

import type { TleLoader, TleSource } from '@/types'
import { fetchResponse } from '@/services/tleLoaders'

const CELESTRAK_GP = 'https://celestrak.org/NORAD/elements/gp.php'

function textLoader(url: string): TleLoader {
  return {
    host: 'celestrak',
    label: url,
    run: async signal => (await fetchResponse(url, signal)).text()
  }
}

export const SOURCE_CELESTRAK_ACTIVE: TleSource = {
  key: 'active',
  loaders: [textLoader(`${CELESTRAK_GP}?GROUP=active&FORMAT=tle`)]
}

export const SOURCE_CELESTRAK_STATIONS: TleSource = {
  key: 'stations',
  loaders: [textLoader(`${CELESTRAK_GP}?GROUP=stations&FORMAT=tle`)]
}
