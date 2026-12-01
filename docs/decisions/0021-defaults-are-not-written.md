# 0021 — What is the default is not written

Status: accepted.

## Decision

`toAttrs` leaves out an opacity of 1, a rotation of 0 and square corners (every radius 0): they say nothing the block does not already say, and a file that writes them is longer and says "set" where nothing was set. The start is the exception: it is always written, also `0px` and from the start (`{"mode":"center","start":"0px","width":"100%"}`), because it is how the block says where it is.

The twins (`core.ts`, `Core.php`) do the same; the golden designs no longer carry `radius: [0,0,0,0]`.
