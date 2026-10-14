# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server (port 4000, set in [vite.config.js](vite.config.js))
- `npm run build` / `npm run preview` — production build / preview
- `npm test` — Vitest unit tests (`src/**/*.test.js`, jsdom, config in [vitest.config.js](vitest.config.js)); `npx vitest run src/services/tle.test.js` runs one file. Fixtures with real TLEs are in [src/test/fixtures.js](src/test/fixtures.js)
- `npm run lint` — ESLint ([eslint.config.js](eslint.config.js)); `npm run format` — Prettier (most files are not yet Prettier-formatted, so don't run it as part of unrelated changes)

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, tests and build on pushes to `main` and on PRs.

## Architecture

Vue 3 (`<script setup>`) + Vuetify 3 + Cesium + satellite.js, built with Vite. Plain JavaScript, no TypeScript. The `@` alias maps to `src/`.

- [src/App.vue](src/App.vue) is the shell: `v-app` with the sidebar nav drawer plus [src/components/AppHeader.vue](src/components/AppHeader.vue), a header on every page (page title from route meta, quick satellite search with the `/` shortcut, data-source menu with refresh, UTC clock, fullscreen, dark/light toggle). `App.vue` applies the saved theme via `useTheme`. Routes are in [src/router/index.js](src/router/index.js): `/home`, `/mission`, `/globe`, `/satellites`, `/satellites/:id`, `/settings`.
- [src/components/CesiumGlobe.vue](src/components/CesiumGlobe.vue) is the single globe component. It takes a `selectedSatellite` prop (`{ name, tleLine1, tleLine2 }`), propagates the TLE with satellite.js (ECI → ECF via `gstime`), draws a ~100‑minute orbit polyline plus a satellite entity whose position is a Cesium `CallbackProperty`, and emits `position-update` (longitude/latitude/altitude, throttled to 1 Hz).
- [src/services/tle.js](src/services/tle.js) fetches and parses CelesTrak TLEs (validated 3-line blocks, `id` taken from the NORAD number, 2h `localStorage` cache). `loadSatellites()` starts with the `dataSource` setting (CelesTrak or SatNOGS) and falls back through the remaining sources (SatNOGS is dev-proxy only because it has no CORS).
- Two views consume it: [src/views/Globe.vue](src/views/Globe.vue) (search, floating panels, a hover tooltip with each satellite's overview from [src/components/globe/SatelliteTooltip.vue](src/components/globe/SatelliteTooltip.vue), and a "live sky" layer: the whole catalog as clickable points coloured by orbit class, with orbit-class and watchlist filters; the selection is kept in `?sat=`). The catalog layer lives in [src/components/globe/catalogLayer.js](src/components/globe/catalogLayer.js): one `PointPrimitiveCollection`, positions computed off the main thread by [src/workers/propagate.worker.js](src/workers/propagate.worker.js) once per second. `CesiumGlobe` destroys its viewer, worker and handlers on unmount and [src/views/Satellites.vue](src/views/Satellites.vue) (globe-free catalog table: search, orbit-class chips, sortable columns for launch, perigee/apogee, period, inclination, eccentricity, rev/day and TLE age, all derived from the TLE; "Track" links to `/globe?sat=<id>`).
- [src/views/Home.vue](src/views/Home.vue) is the analytics dashboard: stat cards, orbit-class donut, launches-by-year and altitude bar charts, constellations and data health, all from [src/services/stats.js](src/services/stats.js) (orbit class, period, apogee/perigee from TLE line 2, no propagation). Widgets live in `src/components/home/`.
- [src/views/MissionControl.vue](src/views/MissionControl.vue) (`/mission`) holds the watchlist (saved as `watchlist` NORAD ids in `useSettings`, max 12) and the mission view: map with the previous/current/next orbit from [src/composables/useLiveSatellite.js](src/composables/useLiveSatellite.js), other watched satellites as clickable dots via [src/composables/useLiveFleet.js](src/composables/useLiveFleet.js), live telemetry, and links to `/globe?sat=<id>` and `/satellites?q=<id>`.
- [src/views/SatelliteDetail.vue](src/views/SatelliteDetail.vue) (`/satellites/:id`, linked from catalog names and Mission control): every TLE field decoded by [src/services/tleElements.js](src/services/tleElements.js) (including B*, RAAN, epoch and mod-10 checksum check), live position, a lazily loaded `CesiumGlobe`, the raw TLE with copy and a watchlist toggle.
- [src/composables/useSettings.js](src/composables/useSettings.js) is a module-level singleton for user settings (`cosmicbit-settings` in `localStorage`, including the theme). `App.vue` applies the theme, `CesiumGlobe` applies base map/atmosphere/grid/orbit settings, and `Globe.vue` formats readouts with [src/utils/format.js](src/utils/format.js). [src/views/Settings.vue](src/views/Settings.vue) only edits the shared object.

## Cesium setup

`vite-plugin-cesium` serves Cesium's static assets and `CESIUM_BASE_URL` is defined as `/cesium` in the Vite config. Vuetify components/directives are auto-imported by `vite-plugin-vuetify`, so `src/main.js` does not import them.
