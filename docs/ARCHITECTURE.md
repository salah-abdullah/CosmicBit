# Architecture

CosmicBit is a client-only app: Vue 3 + Vuetify for the UI, globe.gl / three.js for the 3D globe, satellite.js (SGP4) for orbit maths. There is no backend. This page explains how the pieces fit and why they are built the way they are.

## Data flow

```mermaid
flowchart LR
  Providers["CelesTrak · SatNOGS · fallback APIs"] --> TLE["services/tle.ts<br/>validate · cache · fallback"]
  TLE --> Query["useSatelliteCatalog<br/>TanStack Query, one shared request"]
  Query --> Views["Home · Satellites · Mission · Detail · Globe"]
  Views --> Globe["EarthGlobe.vue"]
  Globe --> Layer["catalogLayer.ts<br/>one THREE.Points cloud"]
  Layer <-- "1 Hz: time in, Float64Array out" --> Worker["propagate.worker.ts<br/>SGP4 for every satellite"]
```

1. **Fetch and validate** (`src/services/tle.ts`). TLEs come from CelesTrak's `gp.php` API, with SatNOGS and community APIs as fallbacks. Only complete 3-line blocks whose catalog number matches on both lines are accepted, and only the newest element set per satellite is kept. External data is never trusted before this step.
2. **Cache and back off.** Results are cached in `localStorage` for 2 hours (the providers update every 2 hours anyway). A host that answers 403 or 429 is skipped for 2 hours across reloads, because retrying on every page load keeps an IP block alive.
3. **One shared request** (`src/composables/useSatelliteCatalog.ts`). A TanStack Query wrapper means every page reads the same in-memory catalog. Views never fetch on their own. Changing the data source changes the query key, and the header's refresh button clears the cache and invalidates the query.
4. **Views stay thin.** They load the catalog, hold page state and lay out components from `src/components/<page>/`.

## Design decisions and the reasoning behind them

### The whole catalog is one `THREE.Points` cloud

About 10,000 satellites move every second. One three.js object per satellite would mean thousands of draw calls and scene-graph nodes. Instead `catalogLayer.ts` owns a single `Points` object whose position buffer is rewritten in place each tick: one draw call. Picking is done in screen space (nearest projected point to the cursor, ignoring points behind the Earth), which avoids raycasting against thousands of objects.

### Propagation runs in a Web Worker

SGP4 for ~10k satellites would drop frames on the main thread. `propagate.worker.ts` receives the TLEs once, then only a timestamp each second, and returns the positions in a single **transferred** `Float64Array` (moved, not copied). The main thread only copies numbers into the GPU buffer.

### globe.gl is used for the Earth only

globe.gl data layers rebuild geometry whenever data changes, which is wrong for data that changes every second. They are used for the Earth (tiles, atmosphere, grid, camera). Everything that moves is plain three.js added to `globe.scene()`.

### Coordinates are converted in exactly one place

SGP4 gives kilometres in an Earth-centred frame; the scene is a sphere of radius 100. Mixing the two is an easy way to get a satellite drawn 10x too far away. `src/utils/globeCoords.ts` is the only module that converts between them, and it has unit tests.

### Every propagation result is checked

Decayed or stale TLEs make satellite.js return `false`, `null` or `NaN`. Each result goes through `Number.isFinite` before it reaches a buffer, a chart or the scene.

### Sunlight and power are real geometry, simplified model

`src/services/sun.ts` computes the sun direction (low-precision almanac formula), the subsolar point, the terminator and a cylindrical Earth-shadow test. `battery.ts` turns the sunlit/eclipse timeline into a charge curve using adjustable capacity, load and solar power, and `power.ts` combines them for the previous, current and next orbit. The timing is real; the power numbers are assumptions the user can change.

### Orbits are drawn node to node

`src/services/orbitPaths.ts` finds the last ascending node (equator crossed heading north) by scanning backwards and bisecting, then samples whole revolutions from there, so orbits start and end at the same place and neighbouring orbits join without a gap. The previous and next orbit visibly drift west because the Earth turns underneath.

### Settings and persistence

User preferences live in one Pinia store persisted to `localStorage`. Stored data is parsed in `try/catch` and merged over defaults, so a corrupted or outdated value can't break startup. Thin composable wrappers pass the shared Pinia instance so modules that load before the app mounts (`tle.ts`, `i18n`) can read settings too.

### Cleanup

`EarthGlobe.vue` disposes its geometries, materials, textures, worker and WebGL context on unmount. Leaving and re-entering the globe page does not leak GPU memory.

### Internationalisation

Six languages (en, de, es, fr, ar, ku) with `vue-i18n`. Arabic switches the whole UI to right-to-left, including Vuetify. A unit test fails if any language has a missing or extra key compared with English. Services return message keys, not text.

## Privacy and security

- No backend, account or tracking.
- Fonts, icons and the mission map's imagery ship with the app. Besides the satellite-data providers, only the globe's NASA GIBS and OpenStreetMap map tiles load from another server.
- Satellite names come from third parties and are rendered as text, never with `v-html`.
- Fetched TLEs and `localStorage` contents are validated at the boundary.

## Testing

Vitest + jsdom, run on real element sets from `src/test/fixtures.ts` (ISS, GPS, GEO and a Molniya orbit). Covered: TLE parsing and validation, checksums, element decoding, orbit classification, the catalog table, settings and watchlist handling, coordinate conversion and translation parity. CI runs lint, tests and a production build on every push and pull request.

## Known limits

See [Limitations and roadmap](../README.md#-limitations-and-roadmap) in the README.
