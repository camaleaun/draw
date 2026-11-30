# 0009 — A text with a height has a vertical position

Status: accepted (0.39).

## Decision

- A text element may have `verticalAlign`: `top` (the default and none: it is not in the model, and not written), `center` or `bottom`. It is `style.typography.verticalAlign`, next to `style.typography.textAlign` (changed in 0.40, decision 0010); the horizontal one stays `align` (`style.typography.textAlign`). Another value is dropped by the cleaner.
- The content of a text with a height is moved down by `(height - the lines) * 0, 0.5 or 1`: `textVerticalOffset( el, h )` / `Text::vertical_offset( $el, $h )`, with the lines counted as `textAutoHeight` counts them. It never moves up (a content taller than its box stays at the top), and a text with no height (Auto) has no room: nothing moves.
- `Svg` and the editor's canvas (`shapes.tsx`) add the offset to the first line's position. A host that draws text its own way (HTML, a PDF) uses the same function to put the content at the same place.
- A group keeps its own `verticalAlignment`; `verticalAlign` is of a text only.

## Consequences

- No file that is already written changes: without `verticalAlign` the offset is 0.
- The editor of the host shows the Cover's 3×3 matrix for a Fixed text, and writes `align` and `verticalAlign` from it.
