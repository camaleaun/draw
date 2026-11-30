# 0018 — A color's alpha and an opacity are one number

Status: accepted (0.45).

## Context

A block with `opacity` 0.2 and a path filled `#3858E926` (alpha 0.149) must be drawn at 0.149 × 0.2 = 0.030. A browser does that. In a PDF the plugin puts the opacity on the `<img>` of the SVG, and php-svg-lib turns the hex alpha into `fill-opacity` rounded to 2 decimals and then **replaces** the graphics state the image set: the PDF was 0.15, five times too strong.

## Decision

`paint(color, opacity)` (JavaScript) and `Svg::paint()` (PHP), with the same fixtures (`packages/fixtures/paint.json`), give an **opaque color and one alpha**: the alpha of the color (`#rgba`, `#rrggbbaa`, `rgba()`, `rgb(r g b / a)`) times the opacity, from 0 to 1, rounded to 4 decimals. `none`, `transparent` and an opacity of 0 are `none`; a name or `currentColor` is kept. A renderer that replaces the alpha (php-svg-lib) is given an opaque color and a float `fill-opacity`/`stroke-opacity`.

## Consequences

- The host decides when to fold: only when the block has an opacity below 1 and a color has an alpha below 1; otherwise the opacity of the whole block stays where it was.
- Folding fades each color on its own: where a semi-transparent fill and stroke overlap, the result differs a little from a browser's layer opacity.
