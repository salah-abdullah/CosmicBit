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
- CelesTrak `active.txt` can be unavailable. Load via `loadSatellites()` in `src/services/tle.js`, which keeps the fallback to `stations.txt` and a user-friendly error message.
- Globe display options come from `useSettings()` and are applied reactively in `CesiumGlobe.vue`; add new ones to `defaultSettings` first.
