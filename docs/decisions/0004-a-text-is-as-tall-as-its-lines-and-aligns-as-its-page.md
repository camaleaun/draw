# 0004 — A text is as tall as its lines, and aligns as its page

Status: accepted (0.29). The alignment half is superseded by 0005.

## Context

A text had a stored height (`h`) that had nothing to do with its font size or its line height, so changing the size left the box as it was, and an empty text needed a made-up one. An editor of blocks
wants a paragraph to be as tall as what it says and to take its alignment from where it is.

## Decision

- **A text that says no height is as tall as its lines (Auto):** no `h` (no layout), or no `size` on the vertical axis of its layout (a mode other than `stretch`). Its height is
  `lines × font size × line height` (`textAutoHeight()` in TypeScript, `Text::auto_height()` in PHP): the lines are one plus a line break in its words (a field is one line, a text that shrinks to fit is
  one), the font size is `fontSizePt()` and the line height `lineHeightFactor()` (14 pt and 1.2 when none is said). Lines the width wraps are not counted, and nothing is cut off.
- **Fixed** is a height (`h`, or `size` on the axis) and **Fill** is `stretch`: what files wrote before is Fixed, so no file changes.
- `resolve()` gives an Auto text its height (and uses it as the forced size of the vertical axis, so a center or end anchor is right); `placed()` keeps it Auto when it is only moved or made wider and its
  height is still its lines'; any other height makes it Fixed. A row, a stack and a grid (`placeChildren()`, `Svg::place_children()`) take the Auto height of a text.
- **The alignment of a text is its own, else its page's (`page.textAlign`), else left** (`textAlignOf()`, `Text::align()`). `Clean` keeps `textAlign` of the page when it is left, center or right.

## Consequences

- A text with no height and no alignment is drawn as before where the host did not know: the host has to read `isAutoHeight()` / `Text::is_auto_height()` and `textAlignOf()` to draw it.
- A wrapped paragraph that is anchored to the center or the end, or placed in a stack, is placed by its explicit lines only: it should be Fixed.
