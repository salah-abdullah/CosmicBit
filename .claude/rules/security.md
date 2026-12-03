# Security Guidelines

CosmicBit is a client-only app with no backend. The relevant risks are in the browser and in the third-party data it loads.

## Checks before any commit

- [ ] No hardcoded secrets or tokens (e.g. a map tile API key). If one is needed, load it from an uncommitted `.env` via `import.meta.env`
- [ ] No `v-html` with fetched or user-supplied text (satellite names come from CelesTrak and are untrusted)
- [ ] Fetched TLE data is validated (complete 3-line blocks, expected line format) before it enters component state
- [ ] `localStorage` data (`cosmicbit-settings`) is parsed in `try/catch` and merged over defaults, never trusted as-is
- [ ] Error messages shown to users don't expose raw stack traces
- [ ] No fonts, images, scripts or styles loaded from third-party servers (no Google Fonts or CDNs): bundle them. The only exceptions are the satellite-data fetches in `src/services/tle.ts` and the NASA GIBS and OpenStreetMap map tiles on the 3D globe; don't add more
- [ ] New data or imagery sources are credited in Settings → Data (`DataSettings.vue`) with their license

## If a secret was committed

Treat it as exposed and rotate it, then check the codebase for the same pattern elsewhere.
