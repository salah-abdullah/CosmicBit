# Architecture decision records

Short records of decisions that shape how CosmicBit is built: the context, the choice, the alternatives and the consequences. [ARCHITECTURE.md](../ARCHITECTURE.md) gives the overall picture; these records explain single decisions in more depth.

| #                                          | Decision                                           | Status   |
| ------------------------------------------ | -------------------------------------------------- | -------- |
| [0001](0001-single-points-cloud.md)        | Draw the whole catalog as one `THREE.Points` cloud | Accepted |
| [0002](0002-propagation-in-web-worker.md)  | Propagate satellites in a Web Worker               | Accepted |
| [0003](0003-tanstack-query-for-catalog.md) | Load the catalog through TanStack Query            | Accepted |
| [0004](0004-client-only-no-backend.md)     | Stay client-only, with no backend                  | Accepted |

## Adding a record

Copy an existing file, use the next number, and keep it to one page. Set the status to `Proposed`, `Accepted`, or `Superseded by NNNN`. Do not rewrite an accepted record; write a new one that supersedes it.
