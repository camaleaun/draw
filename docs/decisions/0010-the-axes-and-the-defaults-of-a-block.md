# 0010 — The axes of a block, and what is the default is not written

Status: accepted (0.40). 0.71 of the plugin is the first version of the format: there is no reader for the names it replaces.

## Decision

- A block says its position, size and anchor in two objects, **`inline`** (`start`, `width`, `mode`, `modeStart`, `modeEnd`) and **`block`** (`start`, `height`, `mode`, `modeStart`, `modeEnd`), and a **`reference`** at the top. `inlineStart`, `blockStart`, `width`, `height` and `layout.horizontal`/`vertical`/`reference` are no more. `modeStart`/`modeEnd` are what `layout`'s `start`/`end` were; the size of an anchor is the `width`/`height`. The two ends of a line are `inline1`, `block1`, `inline2`, `block2`.
- **What is the default is not written:** `mode` `start`, `modeStart` and `modeEnd` `0px`, `reference` `page`, `verticalAlign` `top`; a text's font size 16 pt, line height 1.5 and weight 400; and the font the host says is its default (`defaultFont` option). A layout that says nothing but defaults is a box: `start` and size.
- **A block with an anchor does not write its box** (`start`, and the size of a box): it is what the anchor came to. `inline.start` / `block.start` and the box's size are only for a block with no anchor.
- The draw's own defaults for a text become **16 pt and 1.5** (`DEFAULT_FONT_SIZE`, `DEFAULT_LINE_HEIGHT`, `DEFAULT_FONT_WEIGHT`; PHP `Text::DEFAULT_*`), in the line box, the Auto height and the drawing.
- `verticalAlign` is `style.typography.align.vertical` (0009 said a block attribute of its own; 0012 says `align { text, vertical }`).
- `style` stays as it is: `style.typography`, `style.color`, `style.border`, `style.spacing`, `style.dimensions`.

## Consequences

- A block with an anchor says only the anchor: no stale `start`, no box size; the size of an anchor that has none (a drawing, a text as tall as its lines, a stretch) is simply not there.
- Files written before 0.40 are not read; the host converts what it has once.
- The Draw plugin (`plugins/draw`) keeps its own flat attributes until it is brought up to date.
