---
paths:
  - "src/components/globe/**"
  - "src/views/Satellites.vue"
  - "src/views/Globe.vue"
  - "src/services/tle.js"
  - "src/services/orbitPaths.js"
  - "src/utils/globeCoords.js"
---

# Globe and satellite data

- Satellite objects have the shape `{ id, name, tleLine1, tleLine2 }`. TLE feeds are 3-line blocks (name, line 1, line 2).
- Position math uses satellite.js: `propagate` → `eciToEcf` with `gstime`, all in km. Convert to the globe.gl scene only through `src/utils/globeCoords.js` (`ecfKmToScene`, `packScenePositions` for the worker's metres): the scene is a sphere of radius 100 with axes scene (x, y, z) = ECF (y, z, x).
- Always guard propagation results with `Number.isFinite` checks, since decayed or stale TLEs can produce NaN.
- CelesTrak can be unavailable. Load via `loadSatellites()` in `src/services/tle.js`: it starts with the provider chosen in Settings (`dataSource`: CelesTrak or SatNOGS) and falls back through the other sources, with a user-friendly error message.
- Globe display options come from `useSettings()` and are applied reactively in `EarthGlobe.vue`; add new ones to `defaultSettings` first.
- Orbits are drawn two ways (`orbitStyle` setting), sampled by `src/services/orbitPaths.js`. `passes` (default) draws the previous, current and next orbit as Earth-fixed paths (windows of -1.5…-0.5, -0.5…0.5 and 0.5…1.5 periods around now, re-centred as the clock runs); they never close because the Earth turns under the orbit. `ring` samples one period in ECI and rotates it to ECF with the current GMST, so it is a closed loop. The Home map uses the same three windows and colors (grey / yellow / green) with faded outer ends.
- Draw satellites as three.js objects added to `globe.scene()`, not with globe.gl's data layers (`pointsData`, `pathsData`, ...): those rebuild their geometry on every data change, which is too slow for thousands of satellites moving every second. The catalog is one `THREE.Points` with buffers updated in place, propagated in the Web Worker. `satellite.propagate` can return `null` in satellite.js 6, so read `?.position` instead of destructuring.
- Dispose three.js geometries, materials and textures you create, and free the WebGL context on unmount (`EarthGlobe` does this for the globe).
