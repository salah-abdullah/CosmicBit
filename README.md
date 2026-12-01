# CosmicBit

[![CI](https://github.com/salah-abdullah/CosmicBit/actions/workflows/ci.yml/badge.svg)](https://github.com/salah-abdullah/CosmicBit/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

Real-time satellite tracker in the browser. CosmicBit loads thousands of live orbital element sets (TLEs), propagates them with SGP4 and draws them on an interactive 3D globe, with an analytics dashboard, a sortable catalog, a per-satellite TLE decoder and a mission-control watchlist.

Built with **Vue 3**, **Pinia**, **TanStack Query**, **Vuetify 3**, **globe.gl** / **three.js** and **satellite.js**. Client-only: no backend.

![CosmicBit showcase: live globe, dashboard, catalog and mission control](docs/screenshots/showcase.gif)

[![Watch the full showcase video](docs/screenshots/showcase-poster.jpg)](docs/screenshots/showcase.mp4)

[Watch the full showcase video (MP4)](docs/screenshots/showcase.mp4)

## Features

| Route | What it does |
| --- | --- |
| `/home` | Analytics dashboard: catalog size, orbit-class donut (LEO/MEO/GEO/HEO), launches per year, altitude histogram, top constellations, TLE freshness |
| `/globe` | 3D globe with the **whole catalog as live points** coloured by orbit class, hover tooltips, click-to-track with orbit paths (parts in Earth's shadow highlighted) and live telemetry; selection is kept in the URL (`?sat=25544`) |
| `/satellites` | Searchable, paginated catalog with sortable launch, perigee, apogee, period, inclination, eccentricity, rev/day and TLE age |
| `/satellites/:id` | Every TLE field decoded (B*, RAAN, epoch, mod-10 checksum check), live position and a 3D view |
| `/mission` | Watchlist of up to 12 satellites with a ground-track map of previous/current/next orbit, the day/night terminator, live telemetry and a **simulated battery chart** (real sunlight/eclipse timing, adjustable capacity, load and solar power) |
| `/settings` | Theme, language, base map, atmosphere, grid, day/night lighting, orbit style and colour, units, coordinate format, data source, all saved locally |

Also: `/` quick search, UTC clock, light/dark theme, six languages (English, German, Spanish, French, Arabic with right-to-left layout, Kurdish Kurmanji), and automatic fallback across data providers.

## Architecture

```mermaid
flowchart LR
  subgraph Sources
    CT[CelesTrak]
    SN[SatNOGS]
    FB[Fallback APIs]
  end
  Sources --> TLE["services/tle.js<br/>validate · 2h cache · fallback"]
  TLE --> Views["Home · Satellites · Mission · Detail"]
  TLE --> Globe["views/Globe.vue"]
  Globe --> CG["EarthGlobe.vue<br/>globe.gl + selected satellite + orbit"]
  CG --> Layer["catalogLayer.js<br/>one THREE.Points cloud"]
  Layer <-- "time (1 Hz) / positions<br/>Float64Array, transferred" --> W["propagate.worker.js<br/>SGP4 for every satellite"]
  Settings["settings store (Pinia)<br/>localStorage"] -.-> CG
  Settings -.-> TLE
```

- **`src/services/tle.js`**: fetches TLE text, keeps only valid 3-line blocks, caches it in `localStorage` for 2 hours, and walks a list of providers if the preferred one is down (an expired cache beats an empty screen). Requests can be cancelled with an `AbortSignal`.
- **`src/composables/useSatelliteCatalog.js`**: a TanStack Query wrapper around `loadSatellites()`. Every page asks for the same query key, so they share one request and one in-memory copy; switching the data source or pressing refresh reloads the catalog in place, without a page reload.
- **`src/services/stats.js`, `tleElements.js`**: orbit class, period, perigee/apogee (Kepler's third law) and every TLE field, read straight from the text, with no propagation needed.
- **`src/services/sun.js`, `battery.js`, `power.js`**: sun position, a cylindrical Earth-shadow test and the terminator, plus a simple battery model driven by the sunlit/eclipse timeline of the previous, current and next orbit.
- **`src/workers/propagate.worker.js`**: runs SGP4 for the whole catalog off the main thread and returns positions in one transferable buffer.
- **`src/components/globe/EarthGlobe.vue`**: the only globe component. globe.gl provides the Earth (Esri map tiles, atmosphere, grid, camera); the satellites, orbits, stars and Sun are plain three.js objects in its scene. It disposes them, the worker and the WebGL context on unmount.
- **`src/stores/settings.js`, `watchlist.js`**: Pinia stores. The settings store holds one reactive settings object shared app-wide, validated and merged over defaults when loaded and saved to `localStorage` on every change; the watchlist store adds and removes NORAD ids on top of it. `useSettings()` and `useWatchlist()` in `src/composables/` are thin wrappers that components call.

## Technical decisions

- **Web Worker for propagation.** SGP4 for ~10k satellites takes long enough to drop frames on the main thread. The worker gets the TLEs once, then only a timestamp each second, and sends back a `Float64Array` that is transferred rather than copied.
- **One point cloud, not one object per satellite.** The catalog is a single `THREE.Points` whose position buffer is rewritten in place each second: one draw call for thousands of satellites. globe.gl's own data layers rebuild geometry on every change, so they are used only for the Earth itself. Hover and click pick the nearest point on screen, skipping points behind the Earth.
- **globe.gl instead of CesiumJS.** The globe started on Cesium; it moved to globe.gl (MIT) for a lighter stack built mostly on MIT libraries. The trade-off: no 2D/Columbus views and a spherical rather than ellipsoidal Earth, which is invisible at satellite scale.
- **1 Hz refresh.** Satellites in LEO move ~7.5 km/s, which is a few pixels per second at globe zoom, so updating every second looks smooth and keeps CPU low. Telemetry events are throttled to the same rate.
- **Units.** satellite.js works in km in Earth-centred frames; the globe scene is a sphere of radius 100 with differently labelled axes. The conversion happens in one place (`src/utils/globeCoords.js`), and every propagation result is checked with `Number.isFinite` because decayed or stale TLEs produce `NaN` or `null`.
- **Untrusted data.** Satellite names come from third parties, so they are rendered as text, never with `v-html`. TLE blocks must have matching catalog numbers on both lines, and `localStorage` is parsed in `try/catch` and merged over defaults.
- **Few third-party requests.** Fonts and the mission map's imagery ship with the app; besides the satellite-data providers, only the 3D globe's Esri map tiles come from another server (German courts have ruled that embedding e.g. Google Fonts from Google's servers without consent breaks the GDPR, so anyone hosting CosmicBit publicly should cover these requests in a privacy policy).
- **Tests on the data, not the pixels.** Unit tests cover TLE parsing and validation, checksum, element decoding, orbit classification, the catalog table, settings and watchlist handling with real element sets, and check that every language has exactly the same translation keys. Writing them found bugs such as mismatched TLE lines being accepted and name-less feeds being mis-named.

## Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev        # http://localhost:4000
```

| Script | Description |
| --- | --- |
| `npm run dev` | Vite dev server on port 4000 (also proxies providers without CORS) |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Unit tests (Vitest) |
| `npm run test:watch` | Tests in watch mode |
| `npm run lint` | ESLint |
| `npm run format` | Prettier |

CI runs lint, tests and the build on every push to `main` and on pull requests.

> SatNOGS and AMSAT don't send CORS headers, so they only work through the dev proxy. Production builds use CelesTrak and the CORS-enabled fallbacks.

## Project structure

```
src/
├── components/
│   ├── common/                # Shared pieces: PanelCard, OrbitBadge, FactList, ValueTiles, EmptyState
│   ├── layout/                # AppHeader (title, search, data source, clock, theme)
│   ├── globe/                 # EarthGlobe, catalog point layer, orbit lines, tooltip, picker, toolbar
│   ├── home/                  # Dashboard widgets (stat cards, charts, constellations)
│   ├── mission/               # Watchlist, mission view, ground track map, power panel and battery chart
│   ├── satellites/            # Catalog table and pager
│   ├── satellite-detail/      # Detail header and panels
│   └── settings/              # SettingRow and one component per settings tab
├── stores/                    # Pinia: settings (saved to localStorage), watchlist, shared pinia instance
├── composables/               # useSettings, useSatelliteCatalog, useWatchlist, useLiveSatellite, useLiveFleet, useChartTheme
├── services/                  # TLE loading/parsing, orbit stats, catalog rows, TLE field decoder, orbit sampling, sun/battery/power
├── i18n/                      # vue-i18n setup and one message file per language
├── plugins/                   # Chart.js registration, shared TanStack Query client
├── workers/propagate.worker.js
├── utils/                     # Locale-aware formatting, globe coordinates, simulation clock
├── views/                     # Thin pages: Home, Globe, Satellites, SatelliteDetail, MissionControl, Settings
├── router/index.js
└── test/fixtures.js           # Real TLEs used by the unit tests
```

## Data

Orbital data from [CelesTrak](https://celestrak.org), [SatNOGS DB](https://db.satnogs.org) and the community [TLE API](https://tle.ivanstanojevic.me). TLE accuracy degrades with age (roughly km per day for LEO), so the dashboard shows how fresh the catalog is.

## License

[MIT](LICENSE) © 2026 Salah Abdullah.

The license covers CosmicBit's source code. Orbital data is fetched at runtime from the providers above and stays under their own terms. Third-party libraries keep their own licenses: globe.gl, three.js, satellite.js, Vue, Vuetify and Chart.js are MIT; `h3-js` (used inside globe.gl) and the Material Design Icons font are Apache-2.0. Globe imagery is © Esri, Maxar, Earthstar Geographics and the GIS User Community, credited on the globe; the mission map uses NASA Blue Marble ([source](public/textures/README.md)). SatNOGS DB data is CC BY-SA 4.0; every data source is credited in the app under Settings → Data.
