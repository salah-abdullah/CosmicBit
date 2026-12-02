// Propagates the whole catalog off the main thread so the globe stays smooth.
//
// Messages in:
//   { type: 'init', tles: [[line1, line2], ...] }
//   { type: 'propagate', requestId, timeMs }
// Message out:
//   { type: 'positions', requestId, positions: Float64Array }  // x, y, z in metres (Earth-fixed) per satellite, NaN when unavailable
import * as satellite from 'satellite.js'
import type { SatRec } from '@/types'

const KM_TO_M = 1000

let satrecs: (SatRec | null)[] = []

function toSatrec([line1, line2]: [string, string]): SatRec | null {
  try {
    return satellite.twoline2satrec(line1, line2)
  } catch {
    return null
  }
}

function propagateAll(timeMs: number) {
  const date = new Date(timeMs)
  const gmst = satellite.gstime(date)
  const positions = new Float64Array(satrecs.length * 3).fill(NaN)

  satrecs.forEach((satrec, index) => {
    if (!satrec) return
    // Decayed or malformed element sets make propagate return null or a false position
    const eci = satellite.propagate(satrec, date)?.position
    if (!eci) return
    const ecf = satellite.eciToEcf(eci, gmst)
    if (![ecf.x, ecf.y, ecf.z].every(Number.isFinite)) return
    positions[index * 3] = ecf.x * KM_TO_M
    positions[index * 3 + 1] = ecf.y * KM_TO_M
    positions[index * 3 + 2] = ecf.z * KM_TO_M
  })
  return positions
}

self.onmessage = ({ data }: MessageEvent) => {
  if (data?.type === 'init' && Array.isArray(data.tles)) {
    satrecs = data.tles.map(toSatrec)
    return
  }
  if (data?.type === 'propagate' && Number.isFinite(data.timeMs)) {
    const positions = propagateAll(data.timeMs)
    // Transfer the buffer instead of copying it
    self.postMessage({ type: 'positions', requestId: data.requestId, positions }, [positions.buffer])
  }
}
