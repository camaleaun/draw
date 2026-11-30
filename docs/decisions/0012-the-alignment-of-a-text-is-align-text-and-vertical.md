# 0012 — The alignment of a text is `align { text, vertical }`

Status: accepted (0.41).

## Context

A text said its horizontal alignment in `style.typography.textAlign` (the core's own attribute) and its vertical one, since 0010, in `style.typography.verticalAlign`: two keys of `typography` for one thing, the position of the content in the box. The host's editor offers them as two controls in the block toolbar (Align text, Vertical alignment) and wants them to be written as one.

## Decision

- The alignment of a text is `style.typography.align`, an object with `text` (`left`, `center`, `right`) and `vertical` (`center`, `bottom`). The model keeps `align` and `verticalAlign` as before; only the markup changes.
- What is the default is not written: no `text` when the text takes the host's alignment (0005), no `vertical` for `top`; no `align` when neither is there. When both are, `text` comes first.
- The core's `style.typography.textAlign` is no longer read or written: 0.71 is the first version, there is nothing to migrate, and the shipped templates are written again. A verification block says its alignment the same way.
- `Clean` is unchanged (it works on the model).

## Consequences

- A core that knows `style.typography.textAlign` does not see the alignment of a text of ours; it did not draw our blocks anyway.
- Supersedes where 0002 and 0010 said the keys.
