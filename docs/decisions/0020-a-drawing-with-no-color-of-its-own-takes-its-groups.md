# 0020 — A drawing with no color of its own takes its group's

Status: accepted (0.47). Extends 0016.

## Decision

A group's `color` reaches the drawings in it (an `svg` and a `signature`): the color the paths that say `currentColor` are. A drawing has none of its own when its `color` is not said, is empty, or is `currentColor` (in any case): then it takes the group's, and a group in a group passes it on. A color of its own, including an explicit none (`#00000000`), stays. A drawing takes only the color, never the rest of the typography. `inheritText()` (JavaScript) and `Svg::inherit_text()` (PHP) do the same, with the same fixtures (`typography-group.json`).

## Consequences

`currentColor` in a drawing means "the color of the typography it is in" (the group's, else the template's text color), not a color of its own. A file that wrote `currentColor` on a drawing in a colored group, or had a signature in one, looks different: on purpose.
