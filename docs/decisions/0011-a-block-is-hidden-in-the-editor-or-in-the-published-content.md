# 0011 — A block is hidden in the editor, in the published content, or in both

Status: accepted (0.41).

## Context

A drawing has no viewports to hide a block on (the core's `metadata.blockVisibility` has a `viewport` form for that), but a host that edits a drawing needs two separate choices: to hide a block while editing (to work on what is under it, or to keep it out of the way) and to leave it out of the published content (the page, the PDF). The package kept one boolean, `hidden`, and drew nothing that was hidden.

## Decision

- The model keeps `hidden: true` (hidden in both) or `hidden: { edit?: true, view?: true }` (in the editor, or in the published content), with only what is true; nothing when neither is.
- A block says it in `metadata.blockVisibility`: `false` when it is hidden in both (the core's own value: its PHP drops such a block), `{ editor: false }` or `{ published: false }` when in one. Both keys false are `false`. The core ignores the keys it does not know (its PHP looks only at `viewport`, its List View shows the hidden icon for `false` only), so a block hidden in one place is shown by the core as it is. The core's own `viewport` form is not read.
- The drawing code reads a boolean. A host says the place first: `inContext( elements, 'edit' | 'view' )` (`Visibility::in_context`) gives the elements with `hidden` as `true` for what is hidden in that place, groups included; `hiddenIn` (`Visibility::hidden_in`) asks it of one. `Svg::render` draws the published content, so it works in `view`.
- A flow (row, stack, grid) leaves out of its way only what is `hidden: true`; an object is no hiding until the place is said.
- `Clean` keeps only `edit` and `view`, only when true, and writes `true` when both are.
- `packages/fixtures/visibility.json`: read, write, clean and the projection, the same cases in PHP and TypeScript.

## Consequences

- A host that offers the two choices writes `hidden: { edit: true }` or `{ view: true }`; one that offers one writes `true` as before.
- A host must project to a place before it draws or places anything of its own (the editor `edit`, the render `view`), or an element hidden in one place only would be drawn in both.
