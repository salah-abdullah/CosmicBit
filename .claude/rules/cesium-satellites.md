---
paths:
  - "src/components/CesiumGlobe.vue"
  - "src/views/Satellites.vue"
  - "src/views/Globe.vue"
  - "src/services/tle.js"
---

# Cesium and satellite data

- Satellite objects have the shape `{ id, name, tleLine1, tleLine2 }`. TLE feeds are 3-line blocks (name, line 1, line 2).
- Position math uses satellite.js: `propagate` → `eciToEcf` with `gstime`. satellite.js returns km, but Cesium `Cartesian3` needs meters, so multiply by 1000.
- Always guard propagation results with `Number.isFinite` checks, since decayed or stale TLEs can produce NaN.
- CelesTrak can be unavailable. Load via `loadSatellites()` in `src/services/tle.js`: it starts with the provider chosen in Settings (`dataSource`: CelesTrak or SatNOGS) and falls back through the other sources, with a user-friendly error message.
- Globe display options come from `useSettings()` and are applied reactively in `CesiumGlobe.vue`; add new ones to `defaultSettings` first.
- Orbits are drawn two ways (`orbitStyle` setting). `passes` (default) draws the previous, current and next orbit as Earth-fixed paths (windows of -1.5…-0.5, -0.5…0.5 and 0.5…1.5 periods around now, re-centred as the clock runs); they never close because the Earth turns under the orbit. `ring` samples one period in ECI and rotates it to ECF with the current GMST, so it is a closed loop. The Home map uses the same three windows and colors (grey / yellow / green) with faded outer ends.
- Draw many satellites with Cesium primitives (`PointPrimitiveCollection`), never one entity each, and propagate them in the Web Worker. `satellite.propagate` can return `null` in satellite.js 6, so read `?.position` instead of destructuring.
