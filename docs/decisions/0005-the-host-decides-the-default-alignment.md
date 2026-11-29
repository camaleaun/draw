# 0005 — The host decides the default alignment; the position is inline-start and block-start

Status: accepted (0.30). It supersedes the alignment half of 0004 (a text aligns as its page).

## Context

The page kept a `textAlign` that every text without an alignment inherited. The owner of the certificate plugin does not want that as a setting of the design: the plugin centers a text by itself, and a draw block need not mark `center` (it is not the default of the format) though it may. The page also kept a `bleed` that no renderer used. And the file wrote the position as `x` and `y`, which say nothing about the writing direction.

## Decision

- **The page has no text alignment and no bleed.** `Clean` keeps neither; a file that says them loses them.
- **The alignment of a text is its own, else the default the host gives, else left:** `textAlignOf( el, fallback = 'left' )` and `Text::align( $el, $default = 'left' )`. A text that says `left` is left.
- **The position is written `inline-start` and `block-start`** (the logical names, which follow the writing direction), read back as `x` and `y` of the model. A plain `x` or `y` in a file is no position. The coordinates of a line (`x1 y1 x2 y2`) are SVG's and stay.
- **The attributes of every block are written with their keys in a fixed order**, so two designs with the same values give the same bytes, in TypeScript and in PHP.

## Consequences

- A host that centers its texts passes `'center'`; one that does not passes nothing.
- Files written before 0.30 lose their position and their page alignment (nothing was shipped: there is no migration).
