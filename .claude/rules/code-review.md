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
- [ ] `npm run lint`, `npm test` and `npm run build` succeed; new parsing, validation or data-handling logic (TLE, `localStorage`, catalog) has unit tests; pure math and display helpers don't need them
- [ ] UI changes were checked in the browser (`npm run dev`), including dark and light themes

## Common issues to catch

### Correctness

- globe.gl instances, three.js geometries/materials/textures, workers or timers not cleaned up when a component unmounts
- Missing `Number.isFinite` guards on satellite.js output
- km vs metres mistakes, or converting to scene coordinates anywhere but `src/utils/globeCoords.js`
- TLE fetching/parsing done outside `src/services/tle.js` and `useSatelliteCatalog()` (views should load the catalog through the composable, not fetch on their own)

### Performance

- Propagating thousands of satellites on every render, or recomputing orbits more often than needed
- Adding one three.js object per satellite, or using globe.gl data layers for data that changes every second, instead of updating one buffer in place

## Severity

| Level    | Meaning                                 | Action                  |
| -------- | --------------------------------------- | ----------------------- |
| CRITICAL | Security vulnerability or data loss     | Block: must fix         |
| HIGH     | Bug or significant quality issue        | Warn: should fix        |
| MEDIUM   | Maintainability concern                 | Consider fixing         |
| LOW      | Style or minor suggestion               | Optional                |
