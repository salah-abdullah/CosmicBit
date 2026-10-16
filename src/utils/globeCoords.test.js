import { describe, expect, it } from 'vitest'
import { EARTH_RADIUS_KM, ecfKmToScene, isBehindEarth, packScenePositions } from './globeCoords'

const RADIUS = 100

describe('ecfKmToScene', () => {
  it('puts longitude 0 on +z, 90° E on +x and the north pole on +y', () => {
    expect(ecfKmToScene({ x: EARTH_RADIUS_KM, y: 0, z: 0 }, RADIUS)).toEqual({ x: 0, y: 0, z: RADIUS })
    expect(ecfKmToScene({ x: 0, y: EARTH_RADIUS_KM, z: 0 }, RADIUS)).toEqual({ x: RADIUS, y: 0, z: 0 })
    expect(ecfKmToScene({ x: 0, y: 0, z: EARTH_RADIUS_KM }, RADIUS)).toEqual({ x: 0, y: RADIUS, z: 0 })
  })

  it('returns null for missing or non-finite positions', () => {
    expect(ecfKmToScene(null, RADIUS)).toBeNull()
    expect(ecfKmToScene({ x: NaN, y: 0, z: 0 }, RADIUS)).toBeNull()
  })
})

describe('packScenePositions', () => {
  const metres = EARTH_RADIUS_KM * 1000
  const source = new Float64Array([metres, 0, 0, NaN, NaN, NaN, 0, 0, metres])

  it('skips unknown positions and converts metres to scene units', () => {
    const target = new Float32Array(9)
    const indices = packScenePositions(source, () => true, RADIUS, target)
    expect(indices).toEqual([0, 2])
    expect([...target.slice(0, 6)]).toEqual([0, 0, RADIUS, 0, RADIUS, 0])
  })

  it('skips satellites the filter excludes', () => {
    const target = new Float32Array(9)
    expect(packScenePositions(source, index => index !== 0, RADIUS, target)).toEqual([2])
    expect([...target.slice(0, 3)]).toEqual([0, RADIUS, 0])
  })
})

describe('isBehindEarth', () => {
  const eye = { x: 0, y: 0, z: 500 }

  it('hides points on the far side of the Earth', () => {
    expect(isBehindEarth(eye, { x: 0, y: 0, z: -110 }, RADIUS)).toBe(true)
  })

  it('shows points on the near side and beside the Earth', () => {
    expect(isBehindEarth(eye, { x: 0, y: 0, z: 110 }, RADIUS)).toBe(false)
    expect(isBehindEarth(eye, { x: 150, y: 0, z: -50 }, RADIUS)).toBe(false)
  })
})
