import * as THREE from 'three'

// Small canvas-drawn textures for the globe, so no image files have to be shipped.

const DOT_TEXTURE_PX = 64
const DOT_OUTLINE_SHARE = 0.14
const GLOW_TEXTURE_PX = 128

function createCanvas(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  return canvas
}

function toTexture(canvas: HTMLCanvasElement) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

// A filled circle with an outline, used to draw round points instead of squares.
export function dotTexture(fill: string, outline: string) {
  const canvas = createCanvas(DOT_TEXTURE_PX)
  const context = canvas.getContext('2d')!
  const outlineWidth = DOT_TEXTURE_PX * DOT_OUTLINE_SHARE
  context.beginPath()
  context.arc(DOT_TEXTURE_PX / 2, DOT_TEXTURE_PX / 2, (DOT_TEXTURE_PX - outlineWidth) / 2, 0, Math.PI * 2)
  context.fillStyle = fill
  context.fill()
  context.lineWidth = outlineWidth
  context.strokeStyle = outline
  context.stroke()
  return toTexture(canvas)
}

// A soft round glow that fades to transparent, for the Sun.
export function glowTexture(color: string) {
  const canvas = createCanvas(GLOW_TEXTURE_PX)
  const context = canvas.getContext('2d')!
  const centre = GLOW_TEXTURE_PX / 2
  const gradient = context.createRadialGradient(centre, centre, 0, centre, centre, centre)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(0.15, color)
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, GLOW_TEXTURE_PX, GLOW_TEXTURE_PX)
  return toTexture(canvas)
}
