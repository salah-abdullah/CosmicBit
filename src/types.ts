// Types shared across services, composables and components.

export interface Satellite {
  id: string
  name: string
  tleLine1: string
  tleLine2: string
}

import type { SatRec } from 'satellite.js'

export type { SatRec }

export interface Vec3 {
  x: number
  y: number
  z: number
}

// Ground-track sample: [latitude, longitude, time]
export type TrackSample = [number, number, number]

export type OrbitClass = 'LEO' | 'MEO' | 'GEO' | 'HEO'

export interface TleLoader {
  host: string
  label: string
  run: (signal?: AbortSignal) => Promise<string>
}

export interface TleSource {
  key: string
  loaders: TleLoader[]
}

export interface OrbitElements {
  inclination: number
  eccentricity: number
  periodMin: number
  perigeeKm: number
  apogeeKm: number
}

export interface TleDetails {
  launchYear: number | null
  designator: string
  epochMs: number | null
  ageDays: number | null
}

export interface Settings {
  locale: string
  theme: string
  baseMap: string
  showAtmosphere: boolean
  showGrid: boolean
  distanceUnit: string
  coordinateFormat: string
  showOrbits: boolean
  enableLighting: boolean
  showStars: boolean
  showSun: boolean
  imageryBrightness: number
  orbitColor: string
  orbitWidth: number
  orbitStyle: string
  showSunlight: boolean
  showCatalog: boolean
  pointSize: number
  showLabel: boolean
  timeSpeed: number
  renderQuality: string
  showFps: boolean
  dataSource: string
  watchlist: string[]
}
