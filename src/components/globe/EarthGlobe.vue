<template>
  <div class="globe-wrap">
    <div
      ref="containerEl"
      class="globe-container"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerleave="clearHover"
      @click="onClick"
    />
    <!-- Name of the selected satellite, moved every frame by updateLabel() -->
    <div ref="labelElement" class="satellite-label" hidden>{{ selectedSatellite?.name }}</div>

    <ul v-if="showLegend" class="orbit-legend" :aria-label="t('passes.legend')">
      <li><span class="legend-line dashed" style="--c: #b0bec5" /> {{ t('passes.previous') }}</li>
      <li><span class="legend-line" :style="{ '--c': currentOrbitCss }" /> {{ t('passes.current') }}</li>
      <li><span class="legend-line dashed" style="--c: #69f0ae" /> {{ t('passes.next') }}</li>
      <li v-if="settings.showSunlight">
        <span class="legend-line" :style="{ '--c': SHADOW_CSS }" /> {{ t('passes.shadow') }}
      </li>
    </ul>

    <div v-if="settings.showFps" class="fps">{{ t('globe.fps', { count: formatCount(fps) }) }}</div>
    <div class="credit">{{ baseMapSource.credit }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import Globe, { type GlobeInstance } from 'globe.gl'
import * as THREE from 'three'
import { useI18n } from 'vue-i18n'
import type { Satellite } from '@/types'
import { useSettings } from '@/composables/useSettings'
import { EARTH_RADIUS_KM, isBehindEarth } from '@/utils/globeCoords'
import { createSimClock } from '@/utils/simClock'
import { formatCount } from '@/utils/format'
import { createCatalogLayer } from '@/components/globe/catalogLayer'
import { createOrbitLayer } from '@/components/globe/orbitLayer'
import {
  AMBIENT_LIGHT,
  BASE_MAPS,
  CLICK_TOLERANCE_PX,
  EARTH_VIEW,
  FOCUS_RANGE_KM,
  FOCUS_TRANSITION_MS,
  FPS_WINDOW_MS,
  LABEL_OFFSET_PX,
  MARKER_PICK_PADDING_PX,
  MAX_PIXEL_RATIO,
  ORBIT_COLORS,
  QUALITY_SCALES,
  RESET_TRANSITION_MS,
  SHADOW_CSS
} from '@/components/globe/globeConfig'
import {
  buildOrbitLines,
  createSelectedOrbit,
  selectedScenePosition,
  updatePasses,
  type SelectedOrbit
} from '@/components/globe/selectedOrbit'
import {
  createSceneExtras,
  disposeSceneExtras,
  updateSun,
  type SceneExtras
} from '@/components/globe/sceneExtras'

// `catalog`: optional live layer of many satellites; `visibleIds`: ids of catalog satellites to
// draw, null draws all of them
const props = withDefaults(
  defineProps<{
    selectedSatellite?: Satellite | null
    catalog?: (Satellite & { color: string })[]
    visibleIds?: Set<string> | null
  }>(),
  { selectedSatellite: null, catalog: () => [], visibleIds: null }
)

// 'select' fires with a NORAD id when a catalog point is clicked.
// 'hover' fires with { id, x, y, width, height } (canvas pixels) over a satellite, or null.
const emit = defineEmits<{
  select: [id: string]
  hover: [info: { id: string; x: number; y: number; width: number; height: number } | null]
}>()

interface PointerPosition {
  x: number
  y: number
  width: number
  height: number
}

const container = useTemplateRef<HTMLElement>('containerEl')
const labelEl = useTemplateRef<HTMLElement>('labelElement')
const fps = ref(0)

const { t } = useI18n()
const { settings } = useSettings()
const clock = createSimClock(settings.timeSpeed)

// globe.gl and three.js objects stay outside Vue's reactivity
let globe: GlobeInstance | null = null
let globeRadius = 100
let catalogLayer: ReturnType<typeof createCatalogLayer> | null = null
let orbitLayer: ReturnType<typeof createOrbitLayer> | null = null
let extras: SceneExtras | null = null
let resizeObserver: ResizeObserver | null = null
let frameId = 0
// The selected satellite and its cached orbit samples
let selected: SelectedOrbit | null = null
let isOrbitStale = true
const markerPosition = new THREE.Vector3()
let hasMarker = false
let pointerDown: { x: number; y: number } | null = null
let hoverFrame: number | null = null
let hoveredId: string | null = null
let fpsFrames = 0
let fpsSince = 0
const projected = new THREE.Vector3()

const showLegend = computed(() => Boolean(props.selectedSatellite) && settings.showOrbits)
const currentOrbitCss = computed(() => ORBIT_COLORS[settings.orbitColor] ?? ORBIT_COLORS.Yellow!)

// --- Globe look -------------------------------------------------------------

const baseMapSource = computed(() => BASE_MAPS[settings.baseMap] ?? BASE_MAPS.Satellite!)

function applyBaseMap() {
  if (!globe) return
  const { url, maxLevel } = baseMapSource.value
  globe.globeTileEngineUrl(url).globeTileEngineMaxLevel(maxLevel)
}

function applyGlobeLook() {
  globe?.showAtmosphere(settings.showAtmosphere).showGraticules(settings.showGrid)
  if (extras) extras.stars.visible = settings.showStars
}

// The map is evenly lit (the brightness setting scales it); day/night lighting adds the
// night shade on top, so the terminator is clear on every base map.
function applyLighting() {
  if (!extras) return
  extras.ambient.intensity = AMBIENT_LIGHT * settings.imageryBrightness
  extras.nightShade.mesh.visible = settings.enableLighting
  extras.sprite.visible = settings.showSun
}

function applyQuality() {
  const scale = QUALITY_SCALES[settings.renderQuality] ?? 1
  globe?.renderer().setPixelRatio(Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio) * scale)
}

// --- Selected satellite and its orbit ---------------------------------------

function selectSatellite(sat: Satellite | null | undefined) {
  selected = sat ? createSelectedOrbit(sat) : null
  hasMarker = false
  isOrbitStale = true
  if (extras) extras.marker.visible = false
  orbitLayer?.setLines([])
}

function updateOrbits(nowMs: number) {
  const current = selected
  if (!current?.periodMs || !orbitLayer) return
  const hasMoved = updatePasses(current, nowMs)
  const passes = current.passes
  if (!passes || (!hasMoved && !isOrbitStale)) return
  isOrbitStale = false
  orbitLayer.setLines(
    buildOrbitLines(passes, {
      globeRadius,
      currentColor: currentOrbitCss.value,
      width: settings.orbitWidth,
      showSunlight: settings.showSunlight
    })
  )
}

// Screen position (container pixels) of a scene point, or null when the Earth hides it
function toScreen(point: THREE.Vector3) {
  if (!globe || !container.value) return null
  const camera = globe.camera()
  if (isBehindEarth(camera.position, point, globeRadius)) return null
  projected.copy(point).project(camera)
  if (projected.z > 1) return null
  const { clientWidth: width, clientHeight: height } = container.value
  return { x: ((projected.x + 1) / 2) * width, y: ((1 - projected.y) / 2) * height }
}

function updateLabel() {
  const label = labelEl.value
  if (!label) return
  const screen = hasMarker && settings.showLabel ? toScreen(markerPosition) : null
  label.hidden = !screen
  if (screen) {
    const offset = settings.pointSize / 2 + LABEL_OFFSET_PX
    label.style.transform = `translate(${screen.x}px, ${screen.y - offset}px) translate(-50%, -100%)`
  }
}

function updateMarker(nowMs: number) {
  const marker = extras?.marker
  if (!marker) return
  const point = selected ? selectedScenePosition(selected, nowMs, globeRadius) : null
  hasMarker = point !== null
  if (point) markerPosition.set(point.x, point.y, point.z)
  marker.visible = hasMarker
  if (hasMarker) {
    const attribute = marker.geometry.attributes.position as THREE.BufferAttribute
    markerPosition.toArray(attribute.array as Float32Array)
    attribute.needsUpdate = true
  }
  updateLabel()
}

function countFrame(frameMs: number) {
  fpsFrames += 1
  if (frameMs - fpsSince < FPS_WINDOW_MS) return
  fps.value = Math.round((fpsFrames * FPS_WINDOW_MS) / (frameMs - fpsSince))
  fpsFrames = 0
  fpsSince = frameMs
}

function tick(frameMs: number) {
  frameId = requestAnimationFrame(tick)
  const nowMs = clock.nowMs()
  updateMarker(nowMs)
  updateOrbits(nowMs)
  if (extras) updateSun(extras, nowMs)
  countFrame(frameMs)
}

// --- Camera -----------------------------------------------------------------

function resetView(transitionMs = RESET_TRANSITION_MS) {
  globe?.pointOfView(EARTH_VIEW, transitionMs)
}

// Moves the camera above the satellite
function focusSatellite() {
  if (!globe || !hasMarker) return
  const { lat, lng, altitude } = globe.toGeoCoords(markerPosition)
  globe.pointOfView({ lat, lng, altitude: altitude + FOCUS_RANGE_KM / EARTH_RADIUS_KM }, FOCUS_TRANSITION_MS)
}

defineExpose({ resetView, focusSatellite })

// --- Pointer: hover and click -----------------------------------------------

function pointerPosition(event: MouseEvent): PointerPosition {
  const rect = container.value!.getBoundingClientRect()
  return { x: event.clientX - rect.left, y: event.clientY - rect.top, width: rect.width, height: rect.height }
}

// Catalog points first, then the selected satellite
function satelliteAt({ x, y, width, height }: PointerPosition) {
  const catalogId = catalogLayer?.pick(x, y, width, height)
  if (catalogId) return catalogId
  const screen = hasMarker ? toScreen(markerPosition) : null
  const radius = settings.pointSize / 2 + MARKER_PICK_PADDING_PX
  return screen && Math.hypot(screen.x - x, screen.y - y) <= radius ? (selected?.id ?? null) : null
}

function hoverAt(position: PointerPosition) {
  if (!globe || !container.value) return
  const id = satelliteAt(position)
  catalogLayer?.setHovered(id)
  container.value.style.cursor = id ? 'pointer' : ''
  if (id === null && hoveredId === null) return
  hoveredId = id
  emit('hover', id ? { id, ...position } : null)
}

// Pick at most once per animation frame
function onPointerMove(event: PointerEvent) {
  const position = pointerPosition(event)
  if (hoverFrame) cancelAnimationFrame(hoverFrame)
  hoverFrame = requestAnimationFrame(() => {
    hoverFrame = null
    hoverAt(position)
  })
}

function clearHover() {
  if (hoverFrame) cancelAnimationFrame(hoverFrame)
  hoverFrame = null
  catalogLayer?.setHovered(null)
  if (hoveredId !== null) emit('hover', null)
  hoveredId = null
}

function onPointerDown(event: PointerEvent) {
  pointerDown = { x: event.clientX, y: event.clientY }
}

// Clicking a catalog point selects it; dragging the globe does not
function onClick(event: MouseEvent) {
  if (
    !pointerDown ||
    Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > CLICK_TOLERANCE_PX
  )
    return
  const { x, y, width, height } = pointerPosition(event)
  const id = catalogLayer?.pick(x, y, width, height)
  if (id) emit('select', id)
}

// --- Catalog layer ----------------------------------------------------------

// The catalog layer is created only when a page passes satellites to show
function syncCatalog() {
  if (!globe) return
  if (props.catalog.length === 0) {
    catalogLayer?.destroy()
    catalogLayer = null
    return
  }
  catalogLayer ??= createCatalogLayer({
    scene: globe.scene(),
    camera: globe.camera(),
    globeRadius,
    getTimeMs: clock.nowMs
  })
  catalogLayer.setSatellites(props.catalog)
  syncCatalogVisibility()
}

// The selected satellite is drawn by its own marker, so its catalog point is hidden
function syncCatalogVisibility() {
  const selectedId = props.selectedSatellite?.id
  const visible = props.visibleIds
  catalogLayer?.setVisible(id => id !== selectedId && (!visible || visible.has(id)))
}

// --- Lifecycle --------------------------------------------------------------

function resize() {
  if (!container.value) return
  const { clientWidth: width, clientHeight: height } = container.value
  if (!globe || !width || !height) return
  globe.width(width).height(height)
  orbitLayer?.setResolution(width, height)
}

onMounted(() => {
  const element = container.value
  if (!element) return
  globe = new Globe(element, { animateIn: false })
    .backgroundColor('#000000')
    // The app does its own picking; globe.gl's per-frame hover raycasting is not needed
    .enablePointerInteraction(false)
  globeRadius = globe.getGlobeRadius()
  extras = createSceneExtras(globe, globeRadius, settings.pointSize)
  orbitLayer = createOrbitLayer(globe.scene())
  orbitLayer.setVisible(settings.showOrbits)

  applyBaseMap()
  applyGlobeLook()
  applyLighting()
  applyQuality()

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(element)
  resize()
  // Frame the whole Earth once; the camera is not moved when the satellite changes
  resetView(0)

  selectSatellite(props.selectedSatellite)
  syncCatalog()
  frameId = requestAnimationFrame(tick)
})

watch(() => props.catalog, syncCatalog)
watch(() => [props.visibleIds, props.selectedSatellite?.id], syncCatalogVisibility)
watch(() => props.selectedSatellite, selectSatellite)

watch(() => settings.baseMap, applyBaseMap)
watch(() => [settings.showAtmosphere, settings.showGrid, settings.showStars], applyGlobeLook)
watch(() => [settings.enableLighting, settings.imageryBrightness, settings.showSun], applyLighting)
watch(() => settings.renderQuality, applyQuality)
watch(
  () => settings.timeSpeed,
  speed => clock.setSpeed(speed)
)
watch(
  () => settings.showOrbits,
  isVisible => orbitLayer?.setVisible(isVisible)
)
watch(
  () => settings.pointSize,
  size => {
    if (extras) (extras.marker.material as THREE.PointsMaterial).size = size
  }
)
// These change the orbit lines, which are redrawn on the next frame
watch(
  () => [settings.orbitColor, settings.orbitWidth, settings.orbitStyle, settings.showSunlight],
  () => {
    isOrbitStale = true
  }
)

onBeforeUnmount(() => {
  cancelAnimationFrame(frameId)
  clearHover()
  resizeObserver?.disconnect()
  catalogLayer?.destroy()
  catalogLayer = null
  orbitLayer?.destroy()
  orbitLayer = null
  if (extras) disposeSceneExtras(extras)
  extras = null
  if (globe) {
    const renderer = globe.renderer()
    globe.controls().dispose()
    globe._destructor()
    // Free the WebGL context; browsers only allow a handful at once
    renderer.dispose()
    renderer.forceContextLoss()
  }
  globe = null
})
</script>

<style scoped>
.globe-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #000;
}

.globe-container {
  width: 100%;
  height: 100%;
}

.satellite-label {
  position: absolute;
  top: 0;
  left: 0;
  color: #fff;
  font: 600 0.95rem sans-serif;
  white-space: nowrap;
  text-shadow:
    0 0 3px #000,
    0 0 3px #000,
    0 0 6px #000;
  pointer-events: none;
}

.orbit-legend {
  position: absolute;
  top: 12px;
  right: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 8px 12px;
  list-style: none;
  border-radius: 12px;
  background: rgba(11, 16, 32, 0.7);
  backdrop-filter: blur(8px);
  color: #fff;
  font-size: 0.75rem;
  pointer-events: none;
}

.orbit-legend li {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legend-line {
  width: 22px;
  height: 0;
  border-top: 3px solid var(--c);
}

.legend-line.dashed {
  border-top-style: dashed;
}

.fps {
  position: absolute;
  top: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.6);
  color: #fff;
  font: 0.75rem monospace;
  pointer-events: none;
}

.credit {
  position: absolute;
  left: 8px;
  bottom: 6px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 0.65rem;
  text-shadow: 0 0 2px #000;
  pointer-events: none;
}
</style>
