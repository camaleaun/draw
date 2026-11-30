# 0013 — The padding of a group has four sides, as the core writes it

Status: accepted (0.42).

## Context

A row, a stack and a grid had one padding for the four sides (`style.spacing.padding` as one length). The core's Group has a padding for each side, and a certificate needs it (a stack that holds a logo at the bottom with only the right and left padding).

## Decision

- The markup says `style.spacing.padding` as the core does: one length when the four sides are the same, or an object `{ top, right, bottom, left }` with the sides that are not 0.
- The model keeps `padding` as a number when the four sides are the same, or an object with the sides that are said (what is not said is 0). The reader accepts both; four equal sides, in any form, are the number.
- `flowBoxes()` (TypeScript) and `Flow::boxes()` (PHP) take the four sides: the main axis loses the start and the end side, the cross axis its two, the first element starts at the start side, a grid starts at the left and top sides and shares the width less the left and right ones. `paddingSides()` and `Flow::sides()` read a padding.
- `Clean` keeps a number, or the sides that are numbers (0 to 5000, in the order top, right, bottom, left).

## Consequences

- The gap (`blockGap`) is still one length.
- Nothing written before changes: one length is read and drawn as it was.
