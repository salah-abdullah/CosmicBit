import * as Cesium from 'cesium'

// Draws the whole satellite catalog as one Cesium point collection (fast for thousands of
// points, unlike entities). Positions come from a Web Worker, refreshed once per second of
// real time for the viewer's current clock time.

const REFRESH_INTERVAL_MS = 1000
const POINT_SIZE = 4
const HOVER_POINT_SIZE = 9

export function createCatalogLayer(viewer, { onSelect } = {}) {
  const points = viewer.scene.primitives.add(new Cesium.PointPrimitiveCollection())

  const worker = new Worker(new URL('../../workers/propagate.worker.js', import.meta.url), { type: 'module' })
  const scratch = new Cesium.Cartesian3()
  let satellites = [] // [{ id, name, color }]
  let pointById = new Map()
  const placedIds = new Set() // satellites whose last propagation succeeded
  let isVisible = () => true
  let requestId = 0
  let isWaiting = false
  let hoveredPoint = null

  worker.onmessage = ({ data }) => {
    if (data.type !== 'positions' || data.requestId !== requestId) return
    isWaiting = false
    const { positions } = data
    satellites.forEach((sat, index) => {
      const point = pointById.get(sat.id)
      const x = positions[index * 3]
      if (!point) return
      if (!Number.isFinite(x)) {
        placedIds.delete(sat.id)
        point.show = false
        return
      }
      placedIds.add(sat.id)
      scratch.x = x
      scratch.y = positions[index * 3 + 1]
      scratch.z = positions[index * 3 + 2]
      point.position = scratch // copied by Cesium, so the scratch vector can be reused
      point.show = isVisible(sat.id)
    })
    viewer.scene.requestRender()
  }
  worker.onerror = (error) => console.error('Catalog propagation worker failed', error)

  function requestPositions() {
    if (isWaiting || satellites.length === 0 || viewer.isDestroyed()) return
    isWaiting = true
    requestId += 1
    const timeMs = Cesium.JulianDate.toDate(viewer.clock.currentTime).getTime()
    worker.postMessage({ type: 'propagate', requestId, timeMs })
  }
  const timer = setInterval(requestPositions, REFRESH_INTERVAL_MS)

  // The point picked under the cursor, if it belongs to this layer
  function pointFromPick(picked) {
    return picked?.primitive instanceof Cesium.PointPrimitive && picked.collection === points
      ? picked.primitive
      : null
  }

  // Clicking a point selects it (hover is handled by the globe, which also knows the selected satellite)
  const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas)
  handler.setInputAction(({ position }) => {
    const point = pointFromPick(viewer.scene.pick(position))
    if (point) onSelect?.(point.id.id)
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK)

  return {
    // [{ id, name, tleLine1, tleLine2, color (CSS string) }]
    setSatellites(list) {
      points.removeAll()
      hoveredPoint = null
      satellites = list.map(({ id, name, color }) => ({ id, name, color }))
      pointById = new Map()
      placedIds.clear()
      for (const sat of satellites) {
        const point = points.add({
          show: false, // shown once the first positions arrive
          pixelSize: POINT_SIZE,
          color: Cesium.Color.fromCssColorString(sat.color),
          outlineColor: Cesium.Color.BLACK.withAlpha(0.6),
          outlineWidth: 1,
          id: { id: sat.id, name: sat.name }
        })
        pointById.set(sat.id, point)
      }
      worker.postMessage({ type: 'init', tles: list.map(sat => [sat.tleLine1, sat.tleLine2]) })
      isWaiting = false
      requestPositions()
    },

    // `predicate(id)` decides which satellites are drawn
    setVisible(predicate) {
      isVisible = predicate
      for (const [id, point] of pointById) {
        // Points without a valid position stay hidden
        point.show = placedIds.has(id) && isVisible(id)
      }
      viewer.scene.requestRender()
    },

    // NORAD id of a picked catalog point, or null
    idFromPick(picked) {
      return pointFromPick(picked)?.id.id ?? null
    },

    // Enlarges the hovered point; pass null to clear
    setHovered(id) {
      const point = id ? pointById.get(id) ?? null : null
      if (point === hoveredPoint) return
      if (hoveredPoint) hoveredPoint.pixelSize = POINT_SIZE
      hoveredPoint = point
      if (point) point.pixelSize = HOVER_POINT_SIZE
      viewer.scene.requestRender()
    },

    destroy() {
      clearInterval(timer)
      worker.terminate()
      handler.destroy()
      if (!viewer.isDestroyed()) {
        viewer.scene.primitives.remove(points)
      }
    }
  }
}
