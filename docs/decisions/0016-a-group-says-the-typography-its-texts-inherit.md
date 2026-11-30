# 0016 — A group says the typography its texts inherit

Status: accepted (0.43).

## Context

A text said its own typography. The core's Group has typography (and color) that what is in it inherits. A certificate wants to say it once on a group: a font, a size and a color for a row of texts.

## Decision

- A group says `fontFamily`, `style.typography` (`fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`, `textTransform`, `align.text`) and `style.color.text`, as a text does. The model keeps `font`, `size`, `weight`, `lh`, `ls`, `upper`, `color`, and **`textAlign`** for the alignment of the text (a group's `align` is the flow's: 0053).
- What is in a group **inherits** them: `inheritText()` (TypeScript) and `Svg::inherit_text()` (PHP), called first by `placeChildren()` and `Svg::place_children()` (so the flow measures a text with the size it inherits). A text takes what it does not say (its `align` from the group's `textAlign`); a group in it takes them too, to pass them on (its own `textAlign`). What an element says stays. A drawing (`svg`) takes only the `color` (the one its paths that say `currentColor` are); the other blocks have none.
- **A default is not written** (0010), also under a group that says another value: a text that says 16 px, weight 400 or no uppercase inside a group that says otherwise follows the group. (A text that wants the default there has no way to say it; the editor offers the Reset, which follows the group.)
- `Clean` keeps the typography of a group as it keeps a text's (font, weight, size, color, line height, letter spacing, uppercase, `textAlign`).

## Consequences

- A text is read back from the file as it says: the inherited values are in the resolved elements, not in the file.
- Moving a block out of a group (ungroup, copy, drag out) must write what it inherited, or it changes look: that is the host's (the plugin's `moveEl`).
