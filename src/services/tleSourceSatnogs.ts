// SatNOGS (Satellite Networked Open Ground Station) is a community-run satellite database.
// We fetch TLE data from their public REST API as JSON.
//
// How it works:
//   1. We send a GET request to /api/tle/?format=json.
//   2. SatNOGS responds with a JSON array. Each item has tle0 (name), tle1, and tle2 fields.
//   3. We convert each item to the standard 3-line TLE text format that the rest of the app expects.
//   4. Some names arrive prefixed with "0 " (the old TLE title-line marker) — we strip that.
//
// Limitation: SatNOGS does not send CORS headers, so browsers cannot call it directly.
//   - In development we reach it through the Vite dev proxy (/satnogs → db.satnogs.org).
//   - In production the request fails and the app falls back to CelesTrak automatically.

import type { TleSource } from '@/types'
import { fetchResponse } from '@/services/tleLoaders'

// SatNOGS DB (open data, ~1,700 satellites). It sends no CORS headers, so browsers
// can only reach it through the dev proxy; in production the request fails and we fall back.
const SATNOGS_URL = import.meta.env.DEV
  ? '/satnogs/api/tle/?format=json'
  : 'https://db.satnogs.org/api/tle/?format=json'

interface SatnogsItem {
  tle0?: string
  tle1: string
  tle2: string
  norad_cat_id?: number
}

export const SOURCE_SATNOGS: TleSource = {
  key: 'satnogs',
  loaders: [
    {
      host: 'satnogs',
      label: SATNOGS_URL,
      run: async signal => {
        const items: unknown = await (await fetchResponse(SATNOGS_URL, signal)).json()
        if (!Array.isArray(items)) throw new Error('Unexpected SatNOGS response')
        return (items as SatnogsItem[])
          .filter(item => typeof item?.tle1 === 'string' && typeof item?.tle2 === 'string')
          .map(item => {
            // SatNOGS prefixes some names with the TLE "0 " title marker.
            const name = String(item.tle0 ?? item.norad_cat_id).replace(/^0\s+/, '')
            return `${name}\n${item.tle1}\n${item.tle2}`
          })
          .join('\n')
      }
    }
  ]
}
