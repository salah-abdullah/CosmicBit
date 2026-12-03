import { EARTH_RADIUS_KM } from '@/utils/globeCoords'

export const MS_PER_MINUTE = 60000
// The whole Earth in view, from ~20,000 km above 20° N
export const EARTH_VIEW = { lat: 20, lng: 0, altitude: 20000 / EARTH_RADIUS_KM }
export const RESET_TRANSITION_MS = 1000
export const FOCUS_RANGE_KM = 6000
export const FOCUS_TRANSITION_MS = 1200
export const SUN_REFRESH_MS = 1000
export const CLICK_TOLERANCE_PX = 5
export const MARKER_PICK_PADDING_PX = 4
export const LABEL_OFFSET_PX = 12
export const FPS_WINDOW_MS = 1000
export const MAX_PIXEL_RATIO = 2
// Scene units: the Earth's radius is 100. The Sun is a glow far beyond every satellite.
export const SUN_DISTANCE = 20000
export const SUN_SIZE = 1500
// three.js light units, where π is full strength: the map shows its true colours
export const AMBIENT_LIGHT = Math.PI

export const PASS_COLORS: Record<string, string> = { past: '#b0bec5', next: '#69f0ae' }
// Orbit parts in Earth's shadow, where the satellite runs on battery power
export const SHADOW_CSS = '#7986cb'
export const ORBIT_COLORS: Record<string, string> = {
  Yellow: '#ffff00',
  Cyan: '#00ffff',
  Green: '#00ff00',
  Magenta: '#ff00ff',
  White: '#ffffff'
}
export const QUALITY_SCALES: Record<string, number> = { Low: 0.5, Medium: 0.75, High: 1 }

// Open tile sources, no API key needed. Both credits are mandatory.
export type BaseMapSource = {
  url: (x: number, y: number, level: number) => string
  maxLevel: number
  credit: string
}
export const BASE_MAPS: Record<string, BaseMapSource> = {
  Satellite: {
    url: (x, y, level) =>
      `https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/${level}/${y}/${x}.jpeg`,
    maxLevel: 8,
    credit: 'NASA Earth Observatory, Blue Marble (GIBS)'
  },
  Street: {
    url: (x, y, level) => `https://tile.openstreetmap.org/${level}/${x}/${y}.png`,
    maxLevel: 19,
    credit: '© OpenStreetMap contributors'
  }
}
