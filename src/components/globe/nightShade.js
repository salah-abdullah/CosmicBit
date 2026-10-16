import * as THREE from 'three'

// Darkens the night side of the Earth, with a soft twilight band along the terminator, and
// shows city lights there. It is a transparent sphere just above the surface, so the day
// image underneath keeps its true colours (lighting the globe instead fades so gradually
// that day and night are hard to tell apart).

// Just above the globe (radius 1 = the Earth's surface), ~13 km up
const SHADE_RADIUS = 1.002
const SPHERE_SEGMENTS = 96
const NIGHT_COLOR = '#02061a'
const NIGHT_OPACITY = 0.85
// Half-width of the twilight band, as the sine of the Sun's elevation (~6°, civil twilight)
const TWILIGHT_HALF_WIDTH = 0.1
// Scales the city-light image so lights stand out against the dark side
const LIGHTS_GAIN = 1.6

const vertexShader = `
  varying vec3 vNormal;
  void main() {
    // The sphere sits at the origin, so the position is also the surface normal
    vNormal = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

// Scene axes: north pole on +y, longitude 0 on +z, 90° E on +x (see utils/globeCoords.js).
// The city-light image is equirectangular, read straight from each point's longitude/latitude.
const fragmentShader = `
  #define PI 3.141592653589793
  uniform vec3 sunDirection;
  uniform vec3 nightColor;
  uniform float opacity;
  uniform float twilight;
  uniform float lightsGain;
  uniform sampler2D lightsMap;
  varying vec3 vNormal;
  void main() {
    vec3 normal = normalize(vNormal);
    float sunElevation = dot(normal, sunDirection);
    float darkness = 1.0 - smoothstep(-twilight, twilight, sunElevation);
    vec2 uv = vec2(atan(normal.x, normal.z) / (2.0 * PI) + 0.5, asin(normal.y) / PI + 0.5);
    vec3 lights = min(texture2D(lightsMap, uv).rgb * lightsGain, 1.0);
    float glow = max(lights.r, max(lights.g, lights.b));
    gl_FragColor = vec4(mix(nightColor, lights, glow), darkness * mix(opacity, 1.0, glow));
    #include <colorspace_fragment>
  }
`

export function createNightShade(globeRadius, lightsUrl) {
  const lightsMap = new THREE.TextureLoader().load(lightsUrl)
  lightsMap.colorSpace = THREE.SRGBColorSpace
  // The longitude wraps from 180° to -180° inside a triangle; mipmaps would draw a seam there
  lightsMap.generateMipmaps = false
  lightsMap.minFilter = THREE.LinearFilter

  const material = new THREE.ShaderMaterial({
    uniforms: {
      sunDirection: { value: new THREE.Vector3(1, 0, 0) },
      nightColor: { value: new THREE.Color(NIGHT_COLOR) },
      opacity: { value: NIGHT_OPACITY },
      twilight: { value: TWILIGHT_HALF_WIDTH },
      lightsGain: { value: LIGHTS_GAIN },
      lightsMap: { value: lightsMap }
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false
  })
  material.map = lightsMap // so the globe's cleanup disposes the texture with the material
  const geometry = new THREE.SphereGeometry(globeRadius * SHADE_RADIUS, SPHERE_SEGMENTS, SPHERE_SEGMENTS / 2)
  const mesh = new THREE.Mesh(geometry, material)

  return {
    mesh,
    // Unit vector towards the Sun, in scene axes
    setSunDirection({ x, y, z }) {
      material.uniforms.sunDirection.value.set(x, y, z)
    }
  }
}
