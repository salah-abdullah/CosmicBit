import * as THREE from 'three'
import * as satellite from 'satellite.js'
import type { GlobeInstance } from 'globe.gl'
import { sunDirectionECI } from '@/services/sun'
import { ecfDirectionToScene } from '@/utils/globeCoords'
import { dotTexture, glowTexture } from '@/components/globe/globeTextures'
import { createStarfield } from '@/components/globe/starfield'
import { createNightShade } from '@/components/globe/nightShade'
import { SUN_DISTANCE, SUN_REFRESH_MS, SUN_SIZE } from '@/components/globe/globeConfig'

// Everything the globe adds to the three.js scene besides satellites' orbit lines and catalog
export interface SceneExtras {
  ambient: THREE.AmbientLight
  sprite: THREE.Sprite // the Sun
  nightShade: ReturnType<typeof createNightShade>
  marker: THREE.Points // the selected satellite: a single point
  stars: THREE.Object3D
  sunUpdatedAtMs: number | null
}

export function createSceneExtras(globe: GlobeInstance, globeRadius: number, pointSize: number): SceneExtras {
  const ambient = new THREE.AmbientLight(0xffffff)
  globe.lights([ambient])
  const nightShade = createNightShade(globeRadius)
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTexture('#ffd600'),
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  )
  sprite.scale.setScalar(SUN_SIZE)

  const marker = new THREE.Points(
    new THREE.BufferGeometry(),
    new THREE.PointsMaterial({
      size: pointSize,
      sizeAttenuation: false,
      map: dotTexture('#ffff00', '#ff0000'),
      alphaTest: 0.5
    })
  )
  marker.geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3))
  marker.frustumCulled = false
  marker.visible = false

  const stars = createStarfield()
  globe.scene().add(sprite, marker, stars, nightShade.mesh)
  return { ambient, sprite, nightShade, marker, stars, sunUpdatedAtMs: null }
}

export function updateSun(extras: SceneExtras, nowMs: number) {
  if (extras.sunUpdatedAtMs !== null && Math.abs(nowMs - extras.sunUpdatedAtMs) < SUN_REFRESH_MS) return
  extras.sunUpdatedAtMs = nowMs
  const date = new Date(nowMs)
  const direction = ecfDirectionToScene(satellite.eciToEcf(sunDirectionECI(date), satellite.gstime(date)))
  extras.nightShade.setSunDirection(direction)
  extras.sprite.position.set(direction.x, direction.y, direction.z).multiplyScalar(SUN_DISTANCE)
}

export function disposeSceneExtras(extras: SceneExtras) {
  const objects = [extras.marker, extras.sprite, extras.nightShade.mesh, extras.stars] as (
    THREE.Mesh | THREE.Points | THREE.Sprite
  )[]
  for (const object of objects) {
    object.removeFromParent()
    object.geometry.dispose()
    const material = object.material as THREE.Material & { map?: THREE.Texture | null }
    material.map?.dispose()
    material.dispose()
  }
}
