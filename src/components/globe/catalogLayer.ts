import * as THREE from 'three'
import type { Satellite } from '@/types'
import { isBehindEarth, packScenePositions } from '@/utils/globeCoords'
import { dotTexture } from '@/components/globe/globeTextures'

// Draws the whole satellite catalog as one three.js point cloud (a single draw call for
// thousands of satellites). Positions come from a Web Worker, refreshed once per second of
// real time for the globe's simulated time.

const REFRESH_INTERVAL_MS = 1000
const POINT_SIZE = 4
const HOVER_POINT_SIZE = 9
const PICK_RADIUS_PX = 8

function createPoints(size: number, texture: THREE.Texture, extra: THREE.PointsMaterialParameters = {}) {
  const geometry = new THREE.BufferGeometry()
  const material = new THREE.PointsMaterial({
    size,
    sizeAttenuation: false,
    map: texture,
    alphaTest: 0.5,
    ...extra
  })
  const points = new THREE.Points(geometry, material)
  // Positions change every second, so a cached bounding sphere would cull visible points
  points.frustumCulled = false
  return points
}

interface CatalogLayerOptions {
  scene: THREE.Scene
  camera: THREE.Camera
  globeRadius: number
  getTimeMs: () => number
}

export function createCatalogLayer({ scene, camera, globeRadius, getTimeMs }: CatalogLayerOptions) {
  const texture = dotTexture('#ffffff', 'rgba(0, 0, 0, 0.6)')
  const points = createPoints(POINT_SIZE, texture, { vertexColors: true })
  const hoverPoint = createPoints(HOVER_POINT_SIZE, texture)
  hoverPoint.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3))
  hoverPoint.visible = false
  scene.add(points, hoverPoint)

  const worker = new Worker(new URL('../../workers/propagate.worker.ts', import.meta.url), { type: 'module' })
  let satellites: { id: string; color: THREE.Color }[] = []
  let latestPositions: Float64Array | null = null // ECF metres from the worker
  let drawn: number[] = [] // index into `satellites` for each drawn point
  let positionBuffer = new Float32Array(0)
  let colorBuffer = new Float32Array(0)
  let isVisible: (id: string) => boolean = () => true
  let hoveredId: string | null = null
  let requestId = 0
  let isWaiting = false

  function updateHoverPoint() {
    const index = hoveredId ? drawn.findIndex(satIndex => satellites[satIndex]!.id === hoveredId) : -1
    hoverPoint.visible = index >= 0
    if (index < 0) return
    const attribute = hoverPoint.geometry.attributes.position as THREE.BufferAttribute
    attribute.array.set(positionBuffer.subarray(index * 3, index * 3 + 3))
    attribute.needsUpdate = true
    const material = hoverPoint.material as THREE.PointsMaterial
    material.color.copy(satellites[drawn[index]!]!.color)
  }

  // Packs the satellites that have a position and pass the filter into the point buffers
  function rebuild() {
    if (!latestPositions) return
    drawn = packScenePositions(
      latestPositions,
      index => isVisible(satellites[index]!.id),
      globeRadius,
      positionBuffer
    )
    drawn.forEach((satIndex, pointIndex) => satellites[satIndex]!.color.toArray(colorBuffer, pointIndex * 3))
    points.geometry.attributes.position!.needsUpdate = true
    points.geometry.attributes.color!.needsUpdate = true
    points.geometry.setDrawRange(0, drawn.length)
    updateHoverPoint()
  }

  worker.onmessage = ({ data }: MessageEvent) => {
    if (data.type !== 'positions' || data.requestId !== requestId) return
    isWaiting = false
    latestPositions = data.positions
    rebuild()
  }
  worker.onerror = error => console.error('Catalog propagation worker failed', error)

  function requestPositions() {
    if (isWaiting || satellites.length === 0) return
    isWaiting = true
    requestId += 1
    worker.postMessage({ type: 'propagate', requestId, timeMs: getTimeMs() })
  }
  const timer = setInterval(requestPositions, REFRESH_INTERVAL_MS)

  const scratch = new THREE.Vector3()
  const projected = new THREE.Vector3()

  return {
    // [{ id, name, tleLine1, tleLine2, color (CSS string) }]
    setSatellites(list: (Satellite & { color: string })[]) {
      satellites = list.map(({ id, color }) => ({ id, color: new THREE.Color(color) }))
      positionBuffer = new Float32Array(satellites.length * 3)
      colorBuffer = new Float32Array(satellites.length * 3)
      points.geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(positionBuffer, 3).setUsage(THREE.DynamicDrawUsage)
      )
      points.geometry.setAttribute(
        'color',
        new THREE.BufferAttribute(colorBuffer, 3).setUsage(THREE.DynamicDrawUsage)
      )
      points.geometry.setDrawRange(0, 0) // drawn once the first positions arrive
      drawn = []
      latestPositions = null
      worker.postMessage({ type: 'init', tles: list.map(sat => [sat.tleLine1, sat.tleLine2]) })
      isWaiting = false
      requestPositions()
    },

    // `predicate(id)` decides which satellites are drawn
    setVisible(predicate: (id: string) => boolean) {
      isVisible = predicate
      rebuild()
    },

    // NORAD id of the nearest visible point within a few pixels of (x, y), or null
    pick(x: number, y: number, width: number, height: number) {
      let bestId: string | null = null
      let bestDistanceSq = PICK_RADIUS_PX ** 2
      drawn.forEach((satIndex, pointIndex) => {
        scratch.fromArray(positionBuffer, pointIndex * 3)
        projected.copy(scratch).project(camera)
        if (projected.z > 1) return
        const dx = ((projected.x + 1) / 2) * width - x
        const dy = ((1 - projected.y) / 2) * height - y
        const distanceSq = dx * dx + dy * dy
        if (distanceSq >= bestDistanceSq || isBehindEarth(camera.position, scratch, globeRadius)) return
        bestDistanceSq = distanceSq
        bestId = satellites[satIndex]!.id
      })
      return bestId
    },

    // Enlarges the hovered point; pass null to clear
    setHovered(id: string | null) {
      if (id === hoveredId) return
      hoveredId = id
      updateHoverPoint()
    },

    destroy() {
      clearInterval(timer)
      worker.terminate()
      scene.remove(points, hoverPoint)
      points.geometry.dispose()
      const pointsMaterial = points.material as THREE.Material
      pointsMaterial.dispose()
      hoverPoint.geometry.dispose()
      const hoverMaterial = hoverPoint.material as THREE.Material
      hoverMaterial.dispose()
      texture.dispose()
    }
  }
}
