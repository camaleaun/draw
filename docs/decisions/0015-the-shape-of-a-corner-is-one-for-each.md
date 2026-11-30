# 0015 — The shape of a corner is one for each

Status: accepted (0.42).

## Context

`corner` (`round`, `scoop`, `bevel`, `notch`, `squircle`) was one shape for the four corners, while the radius can be one for each.

## Decision

- `corner` is one shape for all the corners, or an object by corner, `{ topLeft, topRight, bottomRight, bottomLeft }`; a corner that is not said is round.
- `rectPath()` draws each corner in its own shape (`cornerShapeAt()`); `Clean` keeps only the shapes there are, only the corners that are not round, in the order of the corners; all round says nothing.
