# 0008 — The viewBox has its origin

Status: accepted (0.38).

## Decision

- An svg element has `vx` and `vy` (the origin of its viewBox) besides `vw` and `vh`. They are only in the model when they are not 0, and the file says them in the one attribute, `viewBox="vx vy vw vh"`: a viewBox with a 0 origin is written `0 0 vw vh`, so no file that is already written changes.
- The package reads a viewBox with a negative or decimal origin (`"-2 -3 24 28"`, also with commas), writes it back the same, and `Svg` draws it (`<svg viewBox="vx vy vw vh">`).
- The cleaner (`Clean`) keeps `vx` and `vy` within ±`Paths::MAX_VIEWBOX` and drops a 0 or a value that is not a number. `sanitizeSvg()` (TypeScript) returns the origin of the pasted code.
- The viewBox size (`vw`, `vh`) may be absent when the svg says its size: the size is then the viewBox (a unit of it is a point), and the file writes no `viewBox`; the other way round, an svg with no size is as big as its viewBox. With neither it is 100 by 100. A host does not let both be cleared at once.
- A path element and the stored drawings of a host (a signature, a picture) still have no origin.

## Consequences

- Shared fixtures (`packages/fixtures/viewbox.json`) are read by both packages. The golden files do not change.
