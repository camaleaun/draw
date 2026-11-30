# 0019 — A block can be inset: the same distance from both edges

Status: accepted (0.46). Adds a mode to 0017.

## Context

The modes of an axis (start, center, end) all keep the size and move the block. A block that is the box less the same margin on both sides (a frame, a band) was a start and a px size that did not follow the box when it changed size.

## Decision

`mode: "inset"` is one more label of an axis. The file keeps what 0017 says, a start and a size: for a distance `v` the start is `v` px and the size is `calc(100% - 2v px)` (`100%` when `v` is 0). The offset the person sees and edits is `v` (`axisOffset()` is the start); `axisWithOffset()` writes the start **and** the size (clamped between 0 and half the box less 0.5), the one mode where editing the offset changes the size.

- The size is a calc(), so the block follows any box that changes size (page size, orientation, safe margin, a group being resized) with no step of the host.
- `insetValid()` says whether an inset still is one (its size is the box less the start twice); `shownMode()` gives the mode to show: an inset that is not one any more is shown from the start.
- A box written back (`axisFrom()`, after dragging or resizing) stays an inset while it is symmetric, otherwise it is from the start with a px size.
- An inset fills for the ratio lock (`lockedSide()`), as `100%` does.
- The clean-up (`Clean`) and the two readers (`axesFrom`, `axes_from`) accept the new mode.
