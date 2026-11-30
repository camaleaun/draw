# 0017 — A block stores its start and its size; the mode is a label

Status: accepted (0.44). Supersedes the `modeStart` and `modeEnd` of 0010.

## Context

An anchored block said `mode` (start, center, end, stretch) and the offset of that mode (`modeStart`, `modeEnd`): the position the file kept depended on the mode, so changing the mode, the size of the block or the size of its box changed what the offset meant. The owner wants the file to keep one thing: where the block is.

## Decision

- `start` is **always the start edge** of the block, measured from the start of the box it is measured from (the page, its safe margin or the group), with the size (`width`, `height`). `mode` (`center`, `end`; `start` is not written) is only a **label**: it tells a tool how to show and edit the offset.
- The offset of a mode is **computed**: `axisOffset(axis, size, total)` (TypeScript) is the start from the start, `start + size/2 − total/2` from the center and `total − start − size` from the end; `axisWithOffset()` is the other way; `reanchored()` gives the axis of a block whose box changes size (its own or its parent's) with the offset of its mode kept.
- **There is no stretch.** A block that fills is `100%` wide or high (`start` 0); `lockedSide()` follows the size, not a mode. `end` and `modeStart`/`modeEnd` are gone from the file, from `Clean` and from the model (`Axis { mode, start?, size? }`).
- `resolve` is `[origin + start, size]` for every mode; `axisFrom()` (a box dragged or resized) writes `start` and `size`.

## Consequences

- A block anchored to the center does not re-center by itself when its box changes size: the host re-places it with `reanchored()` where a box changes (the editor does).
- A block with a layout in start mode and a plain length for size reads back as a box (x, y, w, h): the same place, written as a box.
