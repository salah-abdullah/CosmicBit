<div align="center">

<img src="public/favicon.svg" alt="CosmicBit logo" width="96" height="96" />

# CosmicBit

### Every satellite in orbit, live in your browser.

Thousands of real orbital element sets propagated with SGP4 and drawn on an interactive 3D globe,<br/>
with an analytics dashboard, a sortable catalog, a TLE decoder and a mission-control watchlist, and no backend at all.

<br/>

![Vue 3](https://img.shields.io/badge/Vue_3-42b883?style=for-the-badge&logo=vuedotjs&logoColor=white)
![Vuetify 3](https://img.shields.io/badge/Vuetify_3-1867C0?style=for-the-badge&logo=vuetify&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white)
![Pinia](https://img.shields.io/badge/Pinia-FFD859?style=for-the-badge&logo=pinia&logoColor=black)
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=for-the-badge&logo=reactquery&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)

[![CI](https://github.com/salah-abdullah/CosmicBit/actions/workflows/ci.yml/badge.svg)](https://github.com/salah-abdullah/CosmicBit/actions/workflows/ci.yml)
![languages](https://img.shields.io/badge/i18n-EN_·_DE_·_ES_·_FR_·_AR_·_KU-orange?style=flat-square)
![license](https://img.shields.io/badge/license-MIT-yellow?style=flat-square)
![backend](https://img.shields.io/badge/backend-none-lightgrey?style=flat-square)

[**Demo**](#-demo) · [**Features**](#-features) · [**Under the hood**](#%EF%B8%8F-under-the-hood) · [**Structure**](#%EF%B8%8F-project-structure) · [**Getting started**](#-getting-started) · [**Contact**](#-contact)

</div>

<br/>

## 🎬 Demo

<p align="center"><img src="docs/screenshots/showcase.gif" alt="CosmicBit demo: live globe, dashboard, catalog and mission control" width="100%" /></p>

<p align="center"><sub>The GIF is compressed. A <b>full-quality video</b> is in <a href="docs/screenshots/showcase.mp4"><code>docs/screenshots/showcase.mp4</code></a>.</sub></p>

## ✨ Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>🌍 Live 3D globe <code>/globe</code></h4>
      The <b>whole catalog as live points</b> coloured by orbit class, with hover tooltips and click-to-track. A selected satellite gets its orbit paths (the part in Earth's shadow highlighted) and live telemetry. The selection lives in the URL (<code>?sat=25544</code>).
    </td>
    <td width="50%" valign="top">
      <h4>📊 Analytics dashboard <code>/home</code></h4>
      Catalog size, an orbit-class donut (LEO/MEO/GEO/HEO), launches per year, an altitude histogram, top constellations and TLE freshness.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>🛰️ Sortable catalog <code>/satellites</code></h4>
      Searchable, paginated table with launch, perigee, apogee, period, inclination, eccentricity, rev/day and TLE age, all derived from the TLE itself.
    </td>
    <td valign="top">
      <h4>🔬 TLE decoder <code>/satellites/:id</code></h4>
      Every TLE field decoded (B*, RAAN, epoch, mod-10 checksum check), plus the live position and a 3D view.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>🎛️ Mission control <code>/mission</code></h4>
      A watchlist of up to 12 satellites with a ground-track map of the previous, current and next orbit, the day/night terminator and live telemetry.
    </td>
    <td valign="top">
      <h4>🔋 Simulated battery</h4>
      A power chart built on real sunlight and eclipse timing, with adjustable capacity, load and solar power.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>🔁 Resilient data</h4>
      CelesTrak first, then automatic fallback across providers. A 2-hour cache, a back-off for hosts that rate-limit you, and an expired cache beats an empty screen.
    </td>
    <td valign="top">
      <h4>🌐 Six languages</h4>
      English, German, Spanish, French, Arabic (right-to-left layout) and Kurdish Kurmanji, switchable at runtime. Light and dark themes.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <h4>⚙️ Settings <code>/settings</code></h4>
      Theme, language, base map, atmosphere, grid, day/night lighting, orbit style and colour, units, coordinate format and data source, all saved locally.
    </td>
    <td valign="top">
      <h4>⌨️ Small touches</h4>
      Press <code>/</code> for quick search from any page, a UTC clock in the header, fullscreen and a one-click catalog refresh.
    </td>
  </tr>
</table>

## ⚙️ Under the hood

<div align="center">

|            ~10k            |                1                |             1 Hz             |        0        |    104     |
| :------------------------: | :-----------------------------: | :--------------------------: | :-------------: | :--------: |
| satellites propagated live | draw call for the whole catalog | refresh, off the main thread | backend servers | unit tests |

</div>

### Engineering decisions

| Challenge                                                 | Solution                                                                                                                                                                                       |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SGP4 for ~10k satellites drops frames on the main thread  | A **Web Worker** receives the TLEs once, then only a timestamp each second, and returns positions in one **transferred** `Float64Array`                                                        |
| One three.js object per satellite does not scale          | The catalog is a **single `THREE.Points` cloud** whose position buffer is rewritten in place: one draw call. Hover and click pick the nearest point on screen and skip points behind the Earth |
| globe.gl data layers rebuild geometry on every change     | They are used only for the Earth. Everything that moves every second is plain three.js                                                                                                         |
| Several pages need the same catalog                       | A **TanStack Query** wrapper (`useSatelliteCatalog`) gives every page one shared request and one in-memory copy. Refresh or a data-source switch reloads it in place                           |
| Providers go down or block heavy clients                  | `services/tle.ts` walks a **list of providers**, honours an `AbortSignal`, and skips a host that answers 403/429 for 2 hours across reloads                                                    |
| Fetched TLEs are untrusted                                | Only **complete 3-line blocks** with matching catalog numbers on both lines are accepted, and only the newest element set per satellite is kept                                                |
| Decayed or stale TLEs produce `NaN` or `null`             | Every propagation result is checked with `Number.isFinite` before it reaches the scene                                                                                                         |
| km, Earth-centred frames and a scene sphere of radius 100 | The conversion lives in **one module** (`utils/globeCoords.ts`), nowhere else                                                                                                                  |
| Satellite names come from third parties                   | Rendered as text, **never with `v-html`**                                                                                                                                                      |
| `localStorage` can hold anything                          | Settings are parsed in `try/catch` and **merged over defaults** before use                                                                                                                     |
| Power needs to follow the real sun                        | `sun.ts` computes the sun direction, a cylindrical Earth-shadow test and the terminator. `battery.ts` and `power.ts` turn the sunlit/eclipse timeline of three orbits into a charge curve      |
| Third-party requests have privacy costs                   | Fonts and the mission map's imagery ship with the app. Besides the data providers, only the globe's map tiles (NASA GIBS, OpenStreetMap) come from other servers                               |
| globe.gl moved off CesiumJS                               | Lighter stack built mostly on MIT libraries. The trade-off: no 2D/Columbus view and a spherical Earth, which is invisible at satellite scale                                                   |

### Architecture

A longer write-up of the data flow and the reasoning behind these choices is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```mermaid
flowchart LR
  subgraph Sources
    CT[CelesTrak]
    SN[SatNOGS]
    FB[Fallback APIs]
  end
  Sources --> TLE["services/tle.ts<br/>validate · 2h cache · fallback"]
  TLE --> Views["Home · Satellites · Mission · Detail"]
  TLE --> Globe["views/Globe.vue"]
  Globe --> CG["EarthGlobe.vue<br/>globe.gl + selected satellite + orbit"]
  CG --> Layer["catalogLayer.ts<br/>one THREE.Points cloud"]
  Layer <-- "time (1 Hz) / positions<br/>Float64Array, transferred" --> W["propagate.worker.ts<br/>SGP4 for every satellite"]
  Settings["settings store (Pinia)<br/>localStorage"] -.-> CG
  Settings -.-> TLE
```

Screens are thin: they load data through the shared catalog query, hold page state and lay out components. `EarthGlobe.vue` is the only globe component and disposes its three.js objects, worker and WebGL context on unmount. Orbit maths (class, period, perigee/apogee, TLE fields) is read straight from the TLE text with no propagation, and everything else (stats, sun, battery) is plain, tested modules under `src/services/`.

## 🗂️ Project structure

About 9,000 lines of Vue and TypeScript. Views stay thin and the logic lives in services, composables and stores:

```text
src/
├── components/
│   ├── common/             PanelCard, OrbitBadge, FactList, ValueTiles, EmptyState
│   ├── layout/             AppHeader (title, search, data source, clock, theme)
│   ├── globe/              EarthGlobe, catalog point layer, orbit lines, tooltip, toolbar
│   ├── home/               Dashboard widgets and charts
│   ├── mission/            Watchlist, ground-track map, power panel and battery chart
│   ├── satellites/         Catalog table and pager
│   ├── satellite-detail/   Detail header and panels
│   └── settings/           One component per settings tab
├── stores/                 Pinia: settings (saved to localStorage), watchlist
├── composables/            useSettings, useSatelliteCatalog, useWatchlist,
│                           useLiveSatellite, useLiveFleet, useChartTheme
├── services/               TLE loading/parsing, orbit stats, catalog rows,
│                           TLE decoder, orbit sampling, sun/battery/power
├── workers/                propagate.worker.ts (SGP4 off the main thread)
├── i18n/                   vue-i18n setup and one message file per language
├── plugins/                Chart.js registration, shared TanStack Query client
├── utils/                  Locale-aware formatting, globe coordinates, simulation clock
├── views/                  Home, Globe, Satellites, SatelliteDetail, MissionControl, Settings
├── router/index.ts
└── test/fixtures.ts        Real TLEs used by the unit tests
```

## ✅ Quality

- [x] **Unit tests** (Vitest + jsdom) on real element sets: TLE parsing and validation, checksums, element decoding, orbit classification, sun and eclipse geometry, the battery model, orbit paths, the catalog table, settings and watchlist handling
- [x] **Translation parity test**: every language must have exactly the same keys as English
- [x] **CI on every push**: lint, tests and production build on GitHub Actions
- [x] **ESLint** across the project
- [x] **Code-split**: globe.gl and three.js only load with the globe and detail pages
- [x] **Clean teardown**: three.js geometries, the worker and the WebGL context are released on unmount
- [x] **Private by design**: no account, no backend, no tracking

## 🚧 Limitations and roadmap

Known limits, stated up front:

- **TLE accuracy decays with age.** SGP4 positions drift by roughly a kilometre per day for low orbits, so the app shows how old each element set is.
- **Earth's shadow is a cylinder.** The eclipse test ignores the penumbra, which shifts eclipse entry and exit by a few seconds in low orbit. The power numbers (capacity, load, solar output) are adjustable assumptions, not telemetry.
- **SatNOGS and AMSAT only work in development.** They send no CORS headers, so they go through the dev proxy. Production builds use CelesTrak and the CORS-enabled fallbacks.
- **No backend means no shared state.** Settings and the watchlist live in the browser's `localStorage` and don't sync between devices.
- **The globe has no keyboard or screen-reader alternative yet.** The satellite table and detail pages cover the same data as text.

Ideas for next:

- Pass prediction for an observer's location (rise, peak and set times)
- More end-to-end coverage (smoke tests already run with `npm run test:e2e`)
- An accessibility pass on the globe

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how the pieces fit and why.

## 🧰 Tech stack

| Area           | Tools                                                          |
| -------------- | -------------------------------------------------------------- |
| Framework      | Vue 3 (`<script setup>`), Vue Router, Vuetify 3                |
| 3D             | globe.gl, three.js (fat-line orbit paths), satellite.js (SGP4) |
| State and data | Pinia, TanStack Query (`@tanstack/vue-query`)                  |
| Charts         | Chart.js with `vue-chartjs`                                    |
| i18n           | vue-i18n (6 languages, RTL support)                            |
| Tooling        | Vite, Vitest, ESLint, Prettier, GitHub Actions                 |

## 🚀 Getting started

Requires Node.js 20+.

```bash
npm install
npm run dev          # http://localhost:4000
```

```bash
npm run build        # production build -> dist/
npm run preview      # serve the production build
npm run lint
npm test
```

> SatNOGS and AMSAT don't send CORS headers, so they only work through the dev proxy. Production builds use CelesTrak and the CORS-enabled fallbacks.

## 📡 Data and licenses

Orbital data comes from [CelesTrak](https://celestrak.org), [SatNOGS DB](https://db.satnogs.org) (CC BY-SA 4.0) and the community [TLE API](https://tle.ivanstanojevic.me). TLE accuracy degrades with age (roughly km per day for LEO), so the dashboard shows how fresh the catalog is. Every source is credited in the app under Settings → Data.

CosmicBit's source code is [MIT](LICENSE). Orbital data stays under its providers' terms, and libraries keep their own licenses: globe.gl, three.js, satellite.js, Vue, Vuetify and Chart.js are MIT; `h3-js` and the Material Design Icons font are Apache-2.0. Globe imagery comes from NASA GIBS (Blue Marble, public domain) and © OpenStreetMap contributors (ODbL); the mission map uses a bundled NASA Blue Marble ([source](public/textures/README.md)).

> Anyone hosting CosmicBit publicly should cover the NASA GIBS and OpenStreetMap tile requests in a privacy policy, since they come from third-party servers.

## 🙏 Credits

Built on [globe.gl](https://globe.gl), [three.js](https://threejs.org), [satellite.js](https://github.com/shashwatak/satellite-js), Vue, Vuetify, Pinia and TanStack Query. Orbital data courtesy of CelesTrak and the SatNOGS community.

## 📬 Contact

<div align="center">

**Salah Abdullah**

[![GitHub](https://img.shields.io/badge/GitHub-salah--abdullah-181717?style=for-the-badge&logo=github)](https://github.com/salah-abdullah)

Questions or feedback? Open an issue or reach out on GitHub.

</div>
