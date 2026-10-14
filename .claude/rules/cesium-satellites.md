---
paths:
  - "src/components/CesiumGlobe.vue"
  - "src/views/Satellites.vue"
  - "src/Main.vue"
---

# Cesium and satellite data

- Satellite objects have the shape `{ name, tleLine1, tleLine2 }`. TLE feeds are 3-line blocks (name, line 1, line 2).
- Position math uses satellite.js: `propagate` → `eciToEcf` with `gstime`. satellite.js returns km, but Cesium `Cartesian3` needs meters, so multiply by 1000.
- Always guard propagation results with `Number.isFinite` checks, since decayed or stale TLEs can produce NaN.
- CelesTrak `active.txt` can be unavailable. Keep the fallback to `stations.txt` and a user-friendly error message.
- Settings in `cosmicbit-settings` (localStorage) are not yet applied to the globe. If you wire them up, read them via the same key and defaults as `src/views/Settings.vue`.
