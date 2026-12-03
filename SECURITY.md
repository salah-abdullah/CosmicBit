# Security policy

CosmicBit is a client-only app with no backend, accounts or secrets. The relevant risks are in the browser and in the third-party data it loads (TLE feeds, map tiles).

## Reporting a vulnerability

Please report security issues privately through GitHub's **Report a vulnerability** button on the repository's Security tab, rather than opening a public issue. Include steps to reproduce and the affected page. You can expect a first reply within a week.

## What is in scope

- Handling of fetched data (TLE parsing and validation) and `localStorage` contents
- Anything that renders third-party text (satellite names are rendered as text, never with `v-html`)
- Third-party requests beyond the documented ones (the satellite-data providers and the NASA GIBS and OpenStreetMap map tiles on the globe)

## Supported versions

Only the latest commit on `main` is supported.
