---
paths:
  - "src/**/*.vue"
  - "src/**/*.js"
---

# Vue conventions

- Use Vue 3 `<script setup>` with plain JavaScript (no TypeScript).
- Use Vuetify components for UI. They are registered globally in `src/main.js`, so don't import them per file.
- Import from `src/` with the `@` alias (e.g. `@/components/CesiumGlobe.vue`).
- Route views go in `src/views/` and are registered in `src/router/index.js`. Add a nav entry in `src/App.vue` for new top-level pages.
- Theme changes go through Vuetify's `useTheme()` (`theme.global.name`), not custom CSS classes.
