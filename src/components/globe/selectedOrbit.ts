import * as satellite from 'satellite.js'
import type { SatRec, Satellite, Vec3 } from '@/types'
import { orbitPeriodMinutes } from '@/services/stats'
import {
  ORBIT_PASSES,
  currentOrbitSpan,
  sampleOrbitPasses,
  splitBySunlight,
  type OrbitSpan,
  type SampledPass
} from '@/services/orbitPaths'
import { ecfKmToScene } from '@/utils/globeCoords'
import type { OrbitLine } from '@/components/globe/orbitLayer'
import { MS_PER_MINUTE, PASS_COLORS, SHADOW_CSS } from '@/components/globe/globeConfig'

export interface SelectedOrbit {
  id: string
  satrec: SatRec
  periodMs: number | null
  passes: Record<'past' | 'current' | 'next', SampledPass> | null
  passSpan: OrbitSpan | null
}

export interface OrbitLineStyle {
  globeRadius: number
  currentColor: string
  width: number
  showSunlight: boolean
}

export function createSelectedOrbit(sat: Satellite): SelectedOrbit {
  const satrec = satellite.twoline2satrec(sat.tleLine1, sat.tleLine2)
  const periodMin = orbitPeriodMinutes(satrec)
  return {
    id: sat.id,
    satrec,
    periodMs: periodMin ? periodMin * MS_PER_MINUTE : null,
    passes: null,
    passSpan: null
  }
}

// Resamples the passes whenever the clock leaves the current orbit (node to node)
export function updatePasses(current: SelectedOrbit, nowMs: number) {
  const span = current.passSpan
  if (current.passes && span && nowMs >= span.startMs && nowMs < span.endMs) return false
  const nextSpan = currentOrbitSpan(current.satrec, nowMs)
  current.passSpan = nextSpan
  current.passes = nextSpan ? sampleOrbitPasses(current.satrec, nextSpan) : null
  return true
}

// Past and next orbits are thinner and dashed so the current one stands out.
// Pieces in Earth's shadow keep the pass style but switch to the shadow colour.
function toLines(line: SampledPass, pass: string, style: OrbitLineStyle): OrbitLine[] {
  const isCurrent = pass === 'current'
  const passColor = isCurrent ? style.currentColor : PASS_COLORS[pass]
  return splitBySunlight(line, style.showSunlight).map(piece => ({
    points: piece.points
      .map(point => ecfKmToScene(point, style.globeRadius))
      .filter((p): p is Vec3 => p !== null),
    color: (piece.isSunlit ? passColor : SHADOW_CSS) as string,
    width: isCurrent ? style.width : Math.max(1, style.width - 1),
    isDashed: !isCurrent
  }))
}

export function buildOrbitLines(passes: NonNullable<SelectedOrbit['passes']>, style: OrbitLineStyle) {
  return ORBIT_PASSES.flatMap(({ key }) => toLines(passes[key as keyof typeof passes], key, style))
}

// Scene position of the satellite, or null when propagation fails (decayed or stale TLE)
export function selectedScenePosition(selected: SelectedOrbit, nowMs: number, globeRadius: number) {
  const date = new Date(nowMs)
  const eci = satellite.propagate(selected.satrec, date)?.position
  return eci ? ecfKmToScene(satellite.eciToEcf(eci, satellite.gstime(date)), globeRadius) : null
}
