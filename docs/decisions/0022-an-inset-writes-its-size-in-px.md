# 0022 — An inset writes its size in px, not as a calc()

Status: accepted. Changes the size of 0019 (the mode, the start and the symmetry are as they were).

## Decision

`insetAxis()` writes the size as the box less the start twice, in px as it resolves (`{"mode":"inset","start":"16px"}` in a page of 841.89 wide: `width: "809.89px"`), and `100%` when the start is 0. A file no longer holds a `calc(100% - …)`.

The cost is that the size does not follow the box by itself: `reanchored()` and `axisFrom()` write it again whenever the box changes (the host calls them when the page or the group changes size). A calc() already in a file is still read (`parseLen`), and becomes a px size the next time the block is written.
