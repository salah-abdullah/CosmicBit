# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Vite dev server (port 4000, set in [vite.config.js](vite.config.js); README still says 5173)
- `npm run build` / `npm run preview` — production build / preview

There is no test runner or linter configured.

## Architecture

Vue 3 (`<script setup>`) + Vuetify 3 + Cesium + satellite.js, built with Vite. Plain JavaScript, no TypeScript. The `@` alias maps to `src/`.

- [src/App.vue](src/App.vue) is the shell: Vuetify nav drawer (routes + dark/light toggle via `useTheme`) wrapping `<router-view />`. Routes are in [src/router/index.js](src/router/index.js): `/home`, `/globe`, `/satellites`, `/settings`.
- [src/components/CesiumGlobe.vue](src/components/CesiumGlobe.vue) is the single globe component. It takes a `selectedSatellite` prop (`{ name, tleLine1, tleLine2 }`), propagates the TLE with satellite.js (ECI → ECF via `gstime`), draws a ~100‑minute orbit polyline plus a satellite entity whose position is a Cesium `CallbackProperty`, and emits `position-update` (longitude/latitude/altitude).
- Two views consume it with their own TLE fetching (duplicated logic, not shared):
  - [src/views/Globe.vue](src/views/Globe.vue) mounts [src/Main.vue](src/Main.vue), which fetches CelesTrak `stations.txt`, parses 3-line TLE blocks, and remounts the globe via `:key` on selection change.
  - [src/views/Satellites.vue](src/views/Satellites.vue) tries CelesTrak `active.txt` first and falls back to `stations.txt` if unavailable.
- [src/views/Settings.vue](src/views/Settings.vue) persists settings (base map, atmosphere, refresh interval, units, etc.) to `localStorage` under `cosmicbit-settings`, but nothing else reads them yet — the globe does not currently apply these settings. Theme is toggled through Vuetify's `theme.global.name`.

## Cesium setup

`vite-plugin-cesium` serves Cesium's static assets and `CESIUM_BASE_URL` is defined as `/cesium` in the Vite config. Vuetify is registered with all components/directives imported globally in [src/main.js](src/main.js).
