# CosmicBit

[![CI](https://github.com/salah-abdullah/CosmicBit/actions/workflows/ci.yml/badge.svg)](https://github.com/salah-abdullah/CosmicBit/actions/workflows/ci.yml)

Real-time satellite tracker in the browser. CosmicBit loads thousands of live orbital element sets (TLEs), propagates them with SGP4 and draws them on an interactive 3D globe, with an analytics dashboard, a sortable catalog, a per-satellite TLE decoder and a mission-control watchlist.

Built with **Vue 3**, **Vuetify 3**, **CesiumJS** and **satellite.js**. Client-only: no backend.

<!--
Screenshots: save them in docs/screenshots/ and uncomment.
![Globe: live sky](docs/screenshots/globe.png)
![Dashboard](docs/screenshots/home.png)
![Satellite detail](docs/screenshots/detail.png)
-->

## Features

| Route | What it does |
| --- | --- |
| `/home` | Analytics dashboard: catalog size, orbit-class donut (LEO/MEO/GEO/HEO), launches per year, altitude histogram, top constellations, TLE freshness |
| `/globe` | 3D globe with the **whole catalog as live points** coloured by orbit class, hover tooltips, click-to-track with orbit paths and live telemetry; selection is kept in the URL (`?sat=25544`) |
| `/satellites` | Searchable, paginated catalog with sortable perigee, apogee, period, inclination, eccentricity and TLE age |
| `/satellites/:id` | Every TLE field decoded (B*, RAAN, epoch, mod-10 checksum check), live position and a 3D view |
| `/mission` | Watchlist of up to 12 satellites with a ground-track map of previous/current/next orbit and live telemetry |
| `/settings` | Theme, base map, atmosphere, grid, orbit style and colour, units, coordinate format, data source, all saved locally |

Also: `/` quick search, UTC clock, light/dark theme, and automatic fallback across data providers.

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
  Globe --> CG["CesiumGlobe.vue<br/>selected satellite + orbit"]
  CG --> Layer["catalogLayer.js<br/>PointPrimitiveCollection"]
  Layer <-- "time (1 Hz) / positions<br/>Float64Array, transferred" --> W["propagate.worker.js<br/>SGP4 for every satellite"]
  Settings["useSettings()<br/>localStorage"] -.-> CG
  Settings -.-> TLE
```

- **`src/services/tle.js`**: fetches TLE text, keeps only valid 3-line blocks, caches it in `localStorage` for 2 hours, and walks a list of providers if the preferred one is down (an expired cache beats an empty screen).
- **`src/services/stats.js`, `tleElements.js`**: orbit class, period, perigee/apogee (Kepler's third law) and every TLE field, read straight from the text, with no propagation needed.
- **`src/workers/propagate.worker.js`**: runs SGP4 for the whole catalog off the main thread and returns positions in one transferable buffer.
- **`src/components/globe/CesiumGlobe.vue`**: the only Cesium component; cleans up its viewer, worker and handlers on unmount.
- **`src/composables/useSettings.js`**: one reactive settings object shared app-wide, validated and merged over defaults when loaded.

## Technical decisions

- **Web Worker for propagation.** SGP4 for ~10k satellites takes long enough to drop frames on the main thread. The worker gets the TLEs once, then only a timestamp each second, and sends back a `Float64Array` that is transferred rather than copied.
- **Primitives, not entities.** One Cesium `PointPrimitiveCollection` for the catalog instead of one `Entity` per satellite. Entities each carry their own property-evaluation overhead; a single primitive collection keeps rendering cheap.
- **1 Hz refresh.** Satellites in LEO move ~7.5 km/s, which is a few pixels per second at globe zoom, so updating every second looks smooth and keeps CPU low. Telemetry events are throttled to the same rate.
- **Units.** satellite.js works in km, Cesium's `Cartesian3` in metres; the conversion happens in one place (`KM_TO_M`), and every propagation result is checked with `Number.isFinite` because decayed or stale TLEs produce `NaN` or `null`.
- **Untrusted data.** Satellite names come from third parties, so they are rendered as text, never with `v-html`. TLE blocks must have matching catalog numbers on both lines, and `localStorage` is parsed in `try/catch` and merged over defaults.
- **Tests on the math, not the pixels.** Unit tests cover TLE parsing, checksum, element decoding, orbit classification and formatting with real element sets. Writing them found three bugs (mismatched TLE lines accepted, name-less feeds mis-named, DMS rounding to `60.0"`).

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
│   ├── globe/                 # CesiumGlobe, catalog point layer, tooltip, picker, toolbar
│   ├── home/                  # Dashboard widgets (stat cards, charts, constellations)
│   ├── mission/               # Watchlist, mission view, ground track map
│   ├── satellites/            # Catalog table and pager
│   ├── satellite-detail/      # Detail header and panels
│   └── settings/              # SettingRow and one component per settings tab
├── composables/               # useSettings, useSatelliteCatalog, useWatchlist, useLiveSatellite, useLiveFleet
├── services/                  # TLE loading/parsing, orbit stats, catalog rows, TLE field decoder
├── workers/propagate.worker.js
├── utils/format.js            # Distance, coordinate, speed and age formatting
├── views/                     # Thin pages: Home, Globe, Satellites, SatelliteDetail, MissionControl, Settings
├── router/index.js
└── test/fixtures.js           # Real TLEs used by the unit tests
```

## Data

Orbital data from [CelesTrak](https://celestrak.org), [SatNOGS DB](https://db.satnogs.org) and the community [TLE API](https://tle.ivanstanojevic.me). TLE accuracy degrades with age (roughly km per day for LEO), so the dashboard shows how fresh the catalog is.
