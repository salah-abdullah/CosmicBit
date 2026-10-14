# CosmicBit

A Vue 3 + Vite application for visualizing and tracking satellites with an interactive 3D globe. CosmicBit combines real-time satellite data visualization with an intuitive user interface powered by Cesium, Vue 3, and Vuetify.

## Features

- 🌐 **Interactive 3D Globe** - Powered by Cesium.js for real-time visualization
- 🛰️ **Satellite Tracking** - Orbit and live position of satellites from CelesTrak TLE data, propagated with satellite.js
- ⚙️ **Settings** - Dark mode, base map, atmosphere, grid and orbit lines, distance units and coordinate format (saved in your browser)
- 📱 **Responsive UI** - Built with Vuetify Material Design components
- ⚡ **Fast Development** - Vite for instant HMR and optimized builds

## Project Setup

### Prerequisites

- Node.js (v16 or higher)
- npm

### Installation

```bash
npm install
```

## Available Scripts

### Development Server

```bash
npm run dev
```

Runs the app in development mode. Open [http://localhost:4000](http://localhost:4000) to view it in the browser.

### Build for Production

```bash
npm run build
```

Builds the app for production to the `dist` folder.

### Preview Production Build

```bash
npm run preview
```

Previews the production build locally.

## Project Structure

```
src/
├── components/
│   └── CesiumGlobe.vue       # Globe, orbit and satellite rendering
├── composables/
│   └── useSettings.js        # Shared, persisted user settings
├── services/
│   └── tle.js                # CelesTrak TLE fetching, parsing, caching
├── utils/
│   └── format.js             # Distance and coordinate formatting
├── views/                    # Home, Globe, Satellites, Settings
├── router/index.js           # Vue Router (lazy-loaded views)
├── App.vue                   # Shell: navigation and theme
└── main.js                   # Entry point
```

## Dependencies

### Core Framework
- **vue** (^3.5.13) - Progressive JavaScript framework
- **vue-router** (^4.5.1) - Official router for Vue.js
- **vite** (^6.3.1) - Next generation frontend tooling

### 3D & Geospatial
- **cesium** (^1.128.0) - WebGL mapping and geospatial visualization
- **satellite.js** (^6.0.0) - Satellite orbital mechanics

### UI Framework
- **vuetify** (^3.8.0-beta.0) - Material Design component framework for Vue 3
- **@mdi/font** (^7.4.47) - Material Design Icons

### Build Tools
- **@vitejs/plugin-vue** (^5.2.2) - Vue 3 support for Vite
- **vite-plugin-cesium** (^1.2.23) - Cesium integration for Vite

## Development

This project uses Vue 3's `<script setup>` syntax for Single File Components (SFCs). For more information, refer to the [Vue 3 Script Setup Guide](https://v3.vuejs.org/api/sfc-script-setup.html).

## License

This project is open source and available under the MIT License.
