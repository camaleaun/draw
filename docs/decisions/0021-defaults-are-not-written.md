# 0021 — What is the default is not written

Status: accepted.

## Decision

`toAttrs` leaves out an opacity of 1, a rotation of 0 and square corners (every radius 0): they say nothing the block does not already say, and a file that writes them is longer and says "set" where nothing was set. A start of `0px` is the exception on an axis whose mode is not `start`: from the center, the end or the inset the start is part of what the block says, so it is written (`{"mode":"center","start":"0px","width":"100%"}`); from the start it is still left out.

The twins (`core.ts`, `Core.php`) do the same; the golden designs no longer carry `radius: [0,0,0,0]`.
