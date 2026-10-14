# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server (port 4000, set in [vite.config.js](vite.config.js); README still says 5173)
- `npm run build` / `npm run preview` — production build / preview

There is no test runner or linter configured.

## Architecture

Vue 3 (`<script setup>`) + Vuetify 3 + Cesium + satellite.js, built with Vite. Plain JavaScript, no TypeScript. The `@` alias maps to `src/`.

- [src/App.vue](src/App.vue) is the shell: Vuetify nav drawer (routes + dark/light toggle via `useTheme`) wrapping `<router-view />`. Routes are in [src/router/index.js](src/router/index.js): `/home`, `/globe`, `/satellites`, `/settings`.
- [src/components/CesiumGlobe.vue](src/components/CesiumGlobe.vue) is the single globe component. It takes a `selectedSatellite` prop (`{ name, tleLine1, tleLine2 }`), propagates the TLE with satellite.js (ECI → ECF via `gstime`), draws a ~100‑minute orbit polyline plus a satellite entity whose position is a Cesium `CallbackProperty`, and emits `position-update` (longitude/latitude/altitude, throttled to 1 Hz).
- [src/services/tle.js](src/services/tle.js) fetches and parses CelesTrak TLEs (validated 3-line blocks, `id` taken from the NORAD number, 2h `localStorage` cache). `loadSatellites()` falls back from `active.txt` to `stations.txt`.
- Two views consume it: [src/views/Globe.vue](src/views/Globe.vue) (stations dropdown + live position readout) and [src/views/Satellites.vue](src/views/Satellites.vue) (searchable virtual list of the active feed). Both remount the globe via `:key`, so `CesiumGlobe` must destroy its viewer on unmount (it does).
- [src/composables/useSettings.js](src/composables/useSettings.js) is a module-level singleton for user settings (`cosmicbit-settings` in `localStorage`, including the theme). `App.vue` applies the theme, `CesiumGlobe` applies base map/atmosphere/grid/orbit settings, and `Globe.vue` formats readouts with [src/utils/format.js](src/utils/format.js). [src/views/Settings.vue](src/views/Settings.vue) only edits the shared object.

## Cesium setup

`vite-plugin-cesium` serves Cesium's static assets and `CESIUM_BASE_URL` is defined as `/cesium` in the Vite config. Vuetify components/directives are auto-imported by `vite-plugin-vuetify`, so `src/main.js` does not import them.
