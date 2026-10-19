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
- Orbits are drawn two ways (`orbitStyle` setting), sampled by `src/services/orbitPaths.js`. `passes` (default) draws the previous, current and next orbit as Earth-fixed paths (real revolutions from ascending node to ascending node: `currentOrbitSpan()` finds the last node before now and the next one, and the windows are -1…0, 0…1 and 1…2 nodal periods from that start, resampled when the clock leaves the current orbit); they never close because the Earth turns under the orbit. `ring` samples one period in ECI and rotates it to ECF with the current GMST, so it is a closed loop. The Mission control map uses the same colors (grey / yellow / green), but on the flat map each orbit runs from map edge to map edge (`sweepTrack()` in `src/services/groundTrack.js`) so every line is unbroken; tracks slower than 1.5 orbits per sweep (GPS, GEO) fall back to node-to-node orbits. Its power chart covers the node-to-node orbits.
- Draw satellites as three.js objects added to `globe.scene()`, not with globe.gl's data layers (`pointsData`, `pathsData`, ...): those rebuild their geometry on every data change, which is too slow for thousands of satellites moving every second. The catalog is one `THREE.Points` with buffers updated in place, propagated in the Web Worker. `satellite.propagate` can return `null` in satellite.js 6, so read `?.position` instead of destructuring.
- Dispose three.js geometries, materials and textures you create, and free the WebGL context on unmount (`EarthGlobe` does this for the globe).
