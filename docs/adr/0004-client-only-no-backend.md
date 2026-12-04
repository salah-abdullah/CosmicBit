# 0004: Stay client-only, with no backend

Status: Accepted

## Context

CosmicBit shows public satellite data. It has no accounts and nothing to store on a server.

## Decision

The app is a static site. The browser fetches TLEs directly from CelesTrak (SatNOGS only through the dev proxy, because it has no CORS), validates them, and keeps settings and the watchlist in `localStorage`.

## Alternatives considered

- **A backend that fetches and caches TLEs:** would hide provider rate limits and CORS issues, but adds hosting, operations and a data-protection surface for no user-visible gain.

## Consequences

- No accounts, tracking or server-side personal data.
- External data is untrusted: TLEs and `localStorage` are validated at the boundary, and satellite names are never rendered with `v-html`.
- The only third-party requests are the satellite-data fetches and the NASA GIBS and OpenStreetMap map tiles. Do not add more; fonts and icons are bundled.
- Provider limits (such as CelesTrak's blocking) are handled in the browser with the 2-hour cache and per-host back-off.
