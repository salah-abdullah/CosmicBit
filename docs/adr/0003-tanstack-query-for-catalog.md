# 0003: Load the catalog through TanStack Query

Status: Accepted (introduced 2026-11-09, commit a888f47)

## Context

Several pages need the same satellite catalog. The providers update every 2 hours, and CelesTrak blocks IPs that download more often.

## Decision

`useSatelliteCatalog()` wraps TanStack Query with the key `['catalog', dataSource]`, a 2-hour stale time and no refetch on focus or reconnect. All views share one in-memory request. Views never fetch on their own. `services/tle.ts` keeps the `localStorage` cache and the per-host back-off.

## Alternatives considered

- **Fetching in each view or in a Pinia store:** duplicates loading, error and cancellation handling and makes duplicate requests easy.
- **Keeping the catalog in the settings store:** mixes server data with user preferences.

## Consequences

- One request for all pages, with built-in loading, error, cancellation and cache state.
- Changing the data source changes the key; the header's refresh button clears the TLE cache and invalidates the query.
- New code must go through the composable. The code-review rules flag TLE fetching anywhere else.
