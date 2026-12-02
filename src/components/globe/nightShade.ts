import * as THREE from 'three'

// Darkens the night side of the Earth, with a soft twilight band along the terminator.
// It is a transparent sphere just above the surface, so it looks the same on every base map
// (lighting the map tiles instead fades so gradually that day and night are hard to tell apart).

// Just above the map tiles (radius 1 = the Earth's surface), ~13 km up
const SHADE_RADIUS = 1.002
const SPHERE_SEGMENTS = 96
const NIGHT_COLOR = '#02061a'
const NIGHT_OPACITY = 0.85
// Half-width of the twilight band, as the sine of the Sun's elevation (~6°, civil twilight)
const TWILIGHT_HALF_WIDTH = 0.1

const vertexShader = `
  varying vec3 vNormal;
  void main() {
    // The sphere sits at the origin, so the position is also the surface normal
    vNormal = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const fragmentShader = `
  uniform vec3 sunDirection;
  uniform vec3 nightColor;
  uniform float opacity;
  uniform float twilight;
  varying vec3 vNormal;
  void main() {
    float sunElevation = dot(normalize(vNormal), sunDirection);
    float darkness = 1.0 - smoothstep(-twilight, twilight, sunElevation);
    gl_FragColor = vec4(nightColor, darkness * opacity);
    #include <colorspace_fragment>
  }
`

export function createNightShade(globeRadius: number) {
  const material = new THREE.ShaderMaterial({
    uniforms: {
      sunDirection: { value: new THREE.Vector3(1, 0, 0) },
      nightColor: { value: new THREE.Color(NIGHT_COLOR) },
      opacity: { value: NIGHT_OPACITY },
      twilight: { value: TWILIGHT_HALF_WIDTH }
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false
  })
  const geometry = new THREE.SphereGeometry(globeRadius * SHADE_RADIUS, SPHERE_SEGMENTS, SPHERE_SEGMENTS / 2)
  const mesh = new THREE.Mesh(geometry, material)

  return {
    mesh,
    // Unit vector towards the Sun, in scene axes
    setSunDirection({ x, y, z }: { x: number; y: number; z: number }) {
      material.uniforms.sunDirection!.value.set(x, y, z)
    }
  }
}
