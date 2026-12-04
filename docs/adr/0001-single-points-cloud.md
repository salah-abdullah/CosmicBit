# 0001: Draw the whole catalog as one `THREE.Points` cloud

Status: Accepted

## Context

The live-sky layer shows about 10,000 satellites, and every position changes once per second.

## Decision

`src/components/globe/catalogLayer.ts` owns a single `THREE.Points` object. Its position and colour buffers are rewritten in place on every tick. Picking is done in screen space: the nearest projected point to the cursor wins, and points behind the Earth are ignored.

## Alternatives considered

- **One three.js object per satellite:** thousands of scene-graph nodes and draw calls.
- **globe.gl data layers:** they rebuild geometry whenever the data changes, which is wrong for data that changes every second.
- **Raycasting for picking:** testing thousands of objects per mouse move is slow; screen-space distance is cheap.

## Consequences

- One draw call for the whole catalog.
- Satellites are not individual objects, so per-satellite effects (labels, hover meshes) must be drawn separately, only for the selected one.
- Buffers must be updated in place and disposed on unmount (`EarthGlobe` does this).
