# 0002: Propagate satellites in a Web Worker

Status: Accepted

## Context

SGP4 for about 10,000 satellites once per second is enough work to drop frames on the main thread, where the globe is also rendering.

## Decision

`src/workers/propagate.worker.ts` receives the TLEs once, then only a timestamp each second. It returns all positions in a single transferred `Float64Array` (moved, not copied). The main thread only copies the numbers into the GPU buffer.

## Alternatives considered

- **Propagating on the main thread:** simplest, but it competes with rendering and input.
- **Propagating less often or only for visible satellites:** saves work but makes the sky look stale and complicates the code.

## Consequences

- The main thread stays responsive while the catalog updates.
- The worker needs its own lifecycle: it is terminated when the globe unmounts.
- Every value coming back goes through `Number.isFinite`, because decayed or stale TLEs make satellite.js return `false`, `null` or `NaN`.
