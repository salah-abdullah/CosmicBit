# Coding Style

## Principles

- **KISS**: prefer the simplest solution that works.
- **DRY**: extract repetition once it is real, not speculative.
- **YAGNI**: don't build features or abstractions before they are needed.

## State and mutation

Vue reactivity relies on in-place mutation of `ref`/`reactive` state, so mutating state inside the component or composable that owns it is fine. Never mutate props. Prefer immutable patterns in plain helper functions.

## File organization

- Many small, cohesive files over a few large ones (200-400 lines typical, 800 max).
- Extract shared logic (TLE fetching/parsing, unit conversion) into modules under `src/` instead of duplicating it across views.

## Error handling

- Handle errors explicitly, and show friendly messages in UI-facing code.
- Log detail with `console.warn` / `console.error`.
- Never silently swallow errors.

## Input validation

Validate at system boundaries: fetched CelesTrak data, `localStorage` contents, and user input. Never trust external data.

## Naming

- Variables and functions: `camelCase`; booleans use `is`/`has`/`should`/`can` prefixes.
- Components and views: `PascalCase` filenames (`CesiumGlobe.vue`).
- Constants: `UPPER_SNAKE_CASE`.
- Composables: `camelCase` with a `use` prefix.

## Avoid

- Magic numbers: name meaningful values (e.g. orbit window in minutes, step size).
- Deep nesting and long functions.
