---
paths:
  - 'src/**/*.vue'
  - 'src/**/*.ts'
---

# Vue conventions

- Use Vue 3 `<script setup>` with TypeScript (`lang="ts"`, type-based `defineProps<...>()`).
- Use Vuetify components for UI. They are auto-imported by `vite-plugin-vuetify`, so don't import them per file.
- Import from `src/` with the `@` alias (e.g. `@/components/globe/EarthGlobe.vue`).
- Route views go in `src/views/` and are registered in `src/router/index.ts`. Add a nav entry in `src/App.vue` for new top-level pages.
- User preferences (including theme) live in `useSettings()`; `App.vue` syncs the theme to Vuetify. Don't read or write `localStorage` for settings anywhere else.
- Keep views thin: a view loads data (`useSatelliteCatalog()`), holds page state and lays out components. Page sections go in `src/components/<page>/` (`home`, `mission`, `globe`, `satellites`, `satellite-detail`, `settings`); pieces used by more than one page go in `src/components/common/` (`PanelCard`, `OrbitBadge`, `FactList`, `ValueTiles`, `EmptyState`).
- Never hardcode UI text. Add the key to `src/i18n/locales/en.ts` and the same key to every other locale (`de`, `es`, `fr`, `ar`, `ku`); `src/i18n/i18n.test.ts` fails on missing or extra keys. Use `const { t } = useI18n()` in components. Services and composables return keys (e.g. `errorKey`), not text.
- Format numbers with `src/utils/format.ts` (`formatCount`, `formatFixed`, `formatDistanceKm`, ...), not `toFixed`/`toLocaleString`, so they follow the app language and stay readable in right-to-left Arabic.
