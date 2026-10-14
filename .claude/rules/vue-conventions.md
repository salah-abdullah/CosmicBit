---
paths:
  - "src/**/*.vue"
  - "src/**/*.js"
---

# Vue conventions

- Use Vue 3 `<script setup>` with plain JavaScript (no TypeScript).
- Use Vuetify components for UI. They are auto-imported by `vite-plugin-vuetify`, so don't import them per file.
- Import from `src/` with the `@` alias (e.g. `@/components/globe/CesiumGlobe.vue`).
- Route views go in `src/views/` and are registered in `src/router/index.js`. Add a nav entry in `src/App.vue` for new top-level pages.
- User preferences (including theme) live in `useSettings()`; `App.vue` syncs the theme to Vuetify. Don't read or write `localStorage` for settings anywhere else.
- Keep views thin: a view loads data (`useSatelliteCatalog()`), holds page state and lays out components. Page sections go in `src/components/<page>/` (`home`, `mission`, `globe`, `satellites`, `satellite-detail`, `settings`); pieces used by more than one page go in `src/components/common/` (`PanelCard`, `OrbitBadge`, `FactList`, `ValueTiles`, `EmptyState`).
