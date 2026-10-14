# Code Review Standards

## When to review

- After writing or modifying code, and before committing to shared branches
- Before merging pull requests
- When changing external fetches, parsing of fetched data, or `localStorage` handling (do an explicit security pass or run `/security-review`)

## Checklist

- [ ] Code is readable and well-named
- [ ] Functions are focused (<50 lines) and files are cohesive (<800 lines)
- [ ] No deep nesting (>4 levels); prefer early returns
- [ ] Errors are handled explicitly, with user-friendly messages in the UI
- [ ] No hardcoded secrets
- [ ] No leftover debug `console.log` (intentional `console.warn` / `console.error` are fine)
- [ ] `npm run lint`, `npm test` and `npm run build` succeed; new logic in `src/services/` or `src/utils/` has unit tests
- [ ] UI changes were checked in the browser (`npm run dev`), including dark and light themes

## Common issues to catch

### Correctness

- Cesium `Viewer`, entities, or timers not cleaned up when a component unmounts
- Missing `Number.isFinite` guards on satellite.js output
- km vs meters mistakes when building `Cesium.Cartesian3`
- Duplicated TLE fetch/parse logic drifting between `Main.vue` and `Satellites.vue` (prefer extracting a shared helper when touching both)

### Performance

- Propagating thousands of satellites on every render, or recomputing orbits more often than needed
- Adding many Cesium entities one by one instead of reusing or batching them

## Severity

| Level    | Meaning                                 | Action                  |
| -------- | --------------------------------------- | ----------------------- |
| CRITICAL | Security vulnerability or data loss     | Block: must fix         |
| HIGH     | Bug or significant quality issue        | Warn: should fix        |
| MEDIUM   | Maintainability concern                 | Consider fixing         |
| LOW      | Style or minor suggestion               | Optional                |
