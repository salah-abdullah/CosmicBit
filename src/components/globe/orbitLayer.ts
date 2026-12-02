import * as THREE from 'three'
import { Line2 } from 'three/examples/jsm/lines/Line2.js'
import { LineGeometry } from 'three/examples/jsm/lines/LineGeometry.js'
import { LineMaterial, type LineMaterialParameters } from 'three/examples/jsm/lines/LineMaterial.js'
import type { Vec3 } from '@/types'

export interface OrbitLine {
  points: Vec3[]
  color: string
  width: number
  isDashed: boolean
}

// Orbit lines for the selected satellite. WebGL can't draw plain lines wider than 1 px,
// so these use three.js "fat lines", which take a width in pixels and support dashes.

// Dash lengths are in scene units (the Earth's radius is 100)
const DASH_SIZE = 4
const GAP_SIZE = 3
const BEHIND_EARTH_OPACITY = 0.25
const SOLID_OPACITY = 0.95
const DASHED_OPACITY = 0.85

export function createOrbitLayer(scene: THREE.Scene) {
  const group = new THREE.Group()
  scene.add(group)
  const resolution = new THREE.Vector2(1, 1)
  let materials: LineMaterial[] = []

  function clear() {
    group.children.forEach(line => (line as Line2).geometry.dispose())
    materials.forEach(material => material.dispose())
    group.clear()
    materials = []
  }

  function addLine(positions: number[], options: LineMaterialParameters, renderOrder: number) {
    const material = new LineMaterial({
      dashSize: DASH_SIZE,
      gapSize: GAP_SIZE,
      transparent: true,
      ...options
    })
    material.resolution.copy(resolution)
    materials.push(material)
    const geometry = new LineGeometry()
    geometry.setPositions(positions)
    const line = new Line2(geometry, material)
    line.computeLineDistances()
    line.renderOrder = renderOrder
    group.add(line)
  }

  return {
    // [{ points: [{ x, y, z }] in scene units, color (CSS), width (px), isDashed }]
    setLines(lines: OrbitLine[]) {
      clear()
      for (const { points, color, width, isDashed } of lines) {
        const positions = points.flatMap(({ x, y, z }) => [x, y, z])
        // The part hidden behind the Earth stays faintly visible
        addLine(
          positions,
          { color: 0xffffff, linewidth: 1, dashed: true, opacity: BEHIND_EARTH_OPACITY, depthTest: false },
          1
        )
        addLine(
          positions,
          {
            color: new THREE.Color(color),
            linewidth: width,
            dashed: isDashed,
            opacity: isDashed ? DASHED_OPACITY : SOLID_OPACITY
          },
          2
        )
      }
    },

    setVisible(isVisible: boolean) {
      group.visible = isVisible
    },

    // Line widths are in pixels, so the materials need the canvas size
    setResolution(width: number, height: number) {
      resolution.set(width, height)
      materials.forEach(material => material.resolution.copy(resolution))
    },

    destroy() {
      clear()
      scene.remove(group)
    }
  }
}
