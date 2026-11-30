# 0007 — The paths of an svg are inner blocks a host may hide

Status: accepted (0.34).

## Context

A drawing (`draw/svg`) is a set of filled paths. A host that edits it as one drawing (the certificate editor shows one SVG, not a block for each path) still wants the file to say the paths as blocks, as the Draw plugin does.

## Decision

- In the file the paths are inner blocks, `draw/svg-path`, one for each path, written with `d`, `fill` and `rule` in that order. A stroke, or any other attribute, is not drawn and is not written, in the file and when it is read (`packages/fixtures/svg-inner.json`, the same in PHP and TypeScript).
- A host may keep the paths as an attribute in memory and show one block; it writes and reads the inner blocks through the `paths: 'inner'` option (the default). `Patch` does not address a path by id: it sets the `paths` of the svg whole.

## Consequences

- Strokes are not supported yet: a drawing that needs them is converted to filled paths first.
