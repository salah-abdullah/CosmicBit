import type { Vec3 } from '@/types'

// Conversions between Earth-fixed (ECF) coordinates and the globe.gl scene.
//
// globe.gl draws the Earth as a sphere of `globeRadius` scene units (100 by default) with
// the north pole on +y, longitude 0 on +z and 90° E on +x. ECF has the north pole on +z,
// longitude 0 on +x and 90° E on +y, so the axes map as scene (x, y, z) = ECF (y, z, x).

// globe.gl's Earth is a sphere, so the mean radius keeps satellites at the right height
export const EARTH_RADIUS_KM = 6371

// An ECF vector with its axes relabelled for the scene, without scaling (for directions).
export function ecfDirectionToScene({ x, y, z }: Vec3): Vec3 {
  return { x: y, y: z, z: x }
}

// ECF km → scene units. Returns null for non-finite input.
export function ecfKmToScene(ecf: Vec3 | null | undefined, globeRadius: number): Vec3 | null {
  if (!ecf || ![ecf.x, ecf.y, ecf.z].every(Number.isFinite)) return null
  const scale = globeRadius / EARTH_RADIUS_KM
  const { x, y, z } = ecfDirectionToScene(ecf)
  return { x: x * scale, y: y * scale, z: z * scale }
}

// Writes ECF positions in metres ([x, y, z] per satellite, NaN when unknown) into a scene
// position buffer, keeping only satellites for which `include(index)` is true.
// Returns how many were written and their indices into the source list.
export function packScenePositions(
  ecfMetres: ArrayLike<number>,
  include: (index: number) => boolean,
  globeRadius: number,
  target: Float32Array | number[]
): number[] {
  const scale = globeRadius / (EARTH_RADIUS_KM * 1000)
  const indices: number[] = []
  const count = ecfMetres.length / 3
  for (let index = 0; index < count; index++) {
    const x = ecfMetres[index * 3]!
    if (!Number.isFinite(x) || !include(index)) continue
    const offset = indices.length * 3
    target[offset] = ecfMetres[index * 3 + 1]! * scale
    target[offset + 1] = ecfMetres[index * 3 + 2]! * scale
    target[offset + 2] = x * scale
    indices.push(index)
  }
  return indices
}

// True when the Earth (a sphere of `radius` at the origin) hides `point` from `eye`.
export function isBehindEarth(eye: Vec3, point: Vec3, radius: number) {
  const dx = point.x - eye.x
  const dy = point.y - eye.y
  const dz = point.z - eye.z
  const lengthSq = dx * dx + dy * dy + dz * dz
  if (lengthSq === 0) return false
  // Closest approach of the eye→point segment to the Earth's centre
  const along = -(eye.x * dx + eye.y * dy + eye.z * dz) / lengthSq
  if (along <= 0 || along >= 1) return false
  const cx = eye.x + dx * along
  const cy = eye.y + dy * along
  const cz = eye.z + dz * along
  return cx * cx + cy * cy + cz * cz < radius * radius
}
