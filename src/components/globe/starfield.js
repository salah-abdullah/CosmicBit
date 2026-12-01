import * as THREE from 'three'

// Random stars as tiny points on a far sphere. Real points stay crisp at any zoom, unlike
// a star image stretched over globe.gl's sky sphere.

const STAR_COUNT = 3000
// Scene units (the Earth's radius is 100); inside the camera's far plane
const STAR_DISTANCE = 30000
const STAR_SIZE_PX = 1.6
const MIN_BRIGHTNESS = 0.35

export function createStarfield() {
  const positions = new Float32Array(STAR_COUNT * 3)
  const colors = new Float32Array(STAR_COUNT * 3)
  const direction = new THREE.Vector3()
  for (let i = 0; i < STAR_COUNT; i++) {
    direction
      .randomDirection()
      .multiplyScalar(STAR_DISTANCE)
      .toArray(positions, i * 3)
    const brightness = MIN_BRIGHTNESS + Math.random() * (1 - MIN_BRIGHTNESS)
    colors.fill(brightness, i * 3, i * 3 + 3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const material = new THREE.PointsMaterial({
    size: STAR_SIZE_PX,
    sizeAttenuation: false,
    vertexColors: true
  })
  return new THREE.Points(geometry, material)
}
