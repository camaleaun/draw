# The block markup

| Block | What it is | Inner blocks |
|---|---|---|
| `draw/frame` | The drawing: `width`, `height` (lengths) and `colors` (variable → color) | the shapes |
| `draw/rect` `draw/ellipse` `draw/line` `draw/path` `draw/image` `draw/text` | a shape, with `x y w h` in points and its own attributes (`fill`, `stroke`, `text`, `src`…) | — |
| `draw/svg` | a group drawn as a nested SVG (`vw`, `vh`, and `w`, `h` when it prefers a size) | `draw/svg-path` (or the block the host says: `blocks: { 'svg-path': 'events-certificates/certificate-path' }`) |
| `draw/group` | a box like `draw/rect` (`fill`, `stroke`, `strokeWidth`, `radius`, `corner`: one shape for all the corners, or one for each, `{ topLeft, topRight, bottomRight, bottomLeft }`, 0015) that holds other shapes; they are placed from its top-left corner, and clipped to it only when `clip` is `true` | the shapes (any, but `-qr`, `-verification` and a signature; up to 3 groups deep, 300 elements in all) |
| `draw/svg-path` | one filled path: `d`, `fill`, `rule` (written in that order; a stroke, or any other attribute, is not drawn and not written) | — |
| `events-certificates/certificate` | the root of a certificate (page, colors, palette, sample…) | the shapes, `-qr`, `-verification`, `-back` |

A shape can only be inside a frame, or a group in one (the editor enforces it, and the plugin draws nothing for a shape that is not in one).

**A group can be a row, a stack or a grid**, as the core's Group variations are (in the same order: Group, Row, Stack, Grid): `arrange` is `row`, `stack` or `grid` (the Group, the free one, has none), with `gap` and
`padding` in points (one number for the four sides, or `{ top, right, bottom, left }` with the sides that are said: 0013), `justify` (`start`, `center`, `end`, `between`: along the row or the stack) and `align` (`start`, `center`, `end`, `stretch`: across it). A grid has `columns` (1 to 24)
columns of one width. What is in it is placed one after the other from the padding, whatever its `x` and `y`; an element with `grow` (a number) shares the room that is left with the others
that grow in a row or a stack, and what is hidden takes no room. The group keeps its own size. A group shows what goes out of its box unless it has `"clip":true`.
`Flow::boxes()` (PHP) and `flowBoxes()` (TypeScript) are the same.

**What is in a group** is placed from the group's top-left corner, and its anchors (`layout`, with `"ref":"parent"`) are to the size of the group:
`x`, `y`, a length in `%` and "fill" (stretch) are of the group's box, not of the page. A group's elements have ids that follow the group's
(`group-2-rect-1`), made again by position when the file is read, like any id.

A **design** is the array an editor and a renderer work on; `Design::to_markup()` writes it as blocks and `Design::from_markup()` reads it
back, in PHP and in TypeScript (`toMarkup()`, `fromMarkup()`), with the same result.

### Options: a design with the blocks of its own plugin

The default above is the native way of the blocks. A second argument to `Design::to_markup()` and `Design::from_markup()` (in TypeScript,
`toMarkup()` and `fromMarkup()`), the same for both directions, lets a plugin keep its design with blocks of its own:

| Option | What it does | Default |
|---|---|---|
| `blocks` | the block of a type, over the default ones: `{ svg: 'events-certificates/certificate-svg' }` | `draw/*` |
| `fallback` | the block that keeps the elements of a type this version does not know | `draw/element` |
| `paths` | `inner`: one `draw/svg-path` inner block for each path; `attribute`: the SVG is **one block** with its paths in the attribute, `{"paths":[{"d":"…"},{"d":"…"}]}`, and no inner blocks | `inner` |

Events Certificates uses `events-certificates/certificate-*` for every shape and `paths: attribute`; the Draw plugin keeps the defaults.

### Element types of the host

The element types a design may have are the shapes above, `qr` and `verification`. A host that has more (Events Certificates has `signature`, the
place of the signer's signature) gives them to the cleaning, with the keys of their colors: `new Clean( array( 'types' => array( 'signature' =>
array( 'color' ) ) ) )`; what an element has beside those keys is what every element has (`id`, `name`, `x y w h`, `layout`, `views`, `rotation`,
`opacity`, `lock`, `slot`). And the block of the type is given in the `blocks` option of `Design` (see Options). Without `types` there are none.

### The names of an element

An element is written with the names a block says, never abbreviated: `width` and `height` (the model's `w` and `h`), `viewBox` (`vx vy vw vh`: the origin `vx` and `vy` is only in the model when it is not 0, and a viewBox with a 0 origin is written `0 0 vw vh`),
`lineHeight` and `letterSpacing` (`lh` and `ls`, also in the hint and the code of a verification), `inline` and `block` for `layout.h` and `layout.v` (decision 0010),
and the text of a `draw/text` written as text (`runs`, a list of `{ text, b, i }` and `{ field, format, b, i }` in the model). the position and the size of a block are written in `inline` and `block` (`start`, `width` and `height`; a plain `x` or `y` in a file is no position), and the two ends of a line `inline1`, `block1`, `inline2`, `block2`; the coordinates of a line (`x1 y1 x2 y2`) stay. An `id` that only counts the
elements (`rect-2`, or the editor's `svg-mwzbwe9c-1`) is not written: it is made again by position (`<type>-<position>`) when the markup is read; an id
that means something (`title`, `logo`) stays. The name an element has when it is made (`Text`, `Rectangle`, `SVG`…) is not written either: `Names::DEFAULT_NAMES`, and the host's own
types in the `names` option (`array( 'signature' => 'Signature', 'image:logo' => 'Community logo' )`). The default name is looked up by `type:slot`, then, for a group, by its layout (`group:row`, `group:stack`, `group:grid`: Row, Stack, Grid), then by type (Group): a group's name that is the default of its own layout is not written. `Names::to_attrs()` / `Names::from_attrs()` (PHP) and `toAttrs()` / `fromAttrs()` (TypeScript) do it, inside
`Design`; the model in memory, the cleaning and the drawing keep the short names. The shapes of the Draw plugin (`draw/rect`…) have the same attributes
(`width`, `height`, `viewBox`).

### The typography of a group

A group may say `fontFamily`, `style.typography` (`fontSize`, `fontWeight`, `lineHeight`, `letterSpacing`, `textTransform`, `align.text`) and `style.color.text`: the texts in it (and the groups in it, to pass it on; a drawing takes only the color) take what they do not say, `inheritText()` and `Svg::inherit_text()`. The model calls the alignment of the text of a group `textAlign` (its `align` is the flow's). A default is not written (0016).

### Lengths, radius and current color

A length an element is anchored by (`layout`: `start`, `end`, `size`) is written in the unit it was written in (`px`, `mm`, `cm`, `in` or `%`; a length in `pt` is read, and written back in `px`: a pixel is a point here): moving or resizing
an element on the canvas changes the number, not the unit (two decimals, three in inches). `px` is the point (`UNITS.px` is 1), the same as in the page's lengths.

A text's `size` is a number of points or a length with its unit (`"12.5px"`, `"4.4mm"`, `"16px"`, `"0.5in"`, `"1cm"`; a text with no unit is
points), kept as it was written up to eight decimals: the unit is in the length, as a margin's, a line height's and a letter spacing's are. `fontSizePt()` (TypeScript) and
`Text::font_size()` (PHP) give the points; an `em` is not a unit of a size, and a length outside 1 to 1000 points is dropped. (0.24.4 wrote `sizeUnit` beside the number; 0.25.0 does not.)

A rectangle's corner `radius` is a number (points), a percentage of the shorter side (`"25%"`, 0 to 50%; 50% makes a pill or a circle) or a length in `rem` (`"1.5rem"`, 16 points each: 0014): `radiusPt()` (TypeScript)
and `Svg::radius()` (PHP). A color may be `currentColor`: the color of the text around it, which the host defines (the certificate's text color).

### The page and its size

The page of a design is kept with lengths with their unit (`width`, `height`, `safe`) and **no version**: the unit says what it is. `width` and
`height` are in the unit that makes both round: `Page::size()` (PHP) and `pageSize()` (TypeScript) give an A4 as `297mm` by `210mm` and a letter as
`11in` by `8.5in`, and px only when neither unit is round.


## A block for a slot

The `blocks` option may name a block for a type **and slot** (`text:date-of-emission`): an element of that type and slot is written as that block, with no `slot` (the block says it), and read back with it.

## The text of a text

The `text` attribute of a `draw/text` (and each language of its `variants`) is written as text, the same in the JavaScript and the PHP package
(`parseRuns` / `Runs::parse`, `runsToText` / `Runs::to_text`; `packages/fixtures/runs.json` is what both read):

```
Dear [[name]], welcome to **[[event]]**, held in *[[location]]*.
```

- `[[key]]` and `[[key:format]]` are fields (a lone `[word]` is text); with the `fields` option only those keys are (the others stay text).
- `**…**` is bold and `*…*` italic, as in markdown (`***…***` is both).
- A switch with no partner (`5 * 3`) is text; a line break is a line break; a backslash before one of `\ * _ [ ] {` makes it text.


## The attributes of a core block (read since 0.26, written since 0.27)

An element says its look with the names a core block says them, and every length has its unit. 0.26 reads both forms; a key of the new form wins over the old one. `tests/golden/markup/*.old.html`
is the form 0.25 wrote and `*.new.html` the new one (made by `tests/tools/make-new-fixture.py` from this table, not by the package); both twins read both to the same design.

| Model | Block attribute |
|---|---|
| `x`, `w`, `layout.h` | `inline`: `start` (the start edge), `width`, and `mode` (start, center, end: a label, 0017); each length with its unit: `"0px"`, `"473.5px"` (read: pt, px, mm, cm, in, or a number of points) |
| `y`, `h`, `layout.v` | `block`: `start`, `height`, `mode` |
| `layout.ref` | `reference` (at the top of the block) |
| `x1`, `y1`, `x2`, `y2`, `qr` | `inline1`, `block1`, `inline2`, `block2`, `qr`, each with its unit |
| `locked: { move?, remove? }` | `lock: { move, remove }`, only what is true; the model keeps `locked` with the same two keys (nothing when neither is true; a boolean is no lock) |
| `lock` (a number: the ratio kept) | `style.dimensions.aspectRatio` |
| `name` | `metadata.name` |
| `hidden: true` (hidden in the editor and in the published content), `hidden: { edit?: true, view?: true }` (in one of them) | `metadata.blockVisibility: false`; `{ editor: false }` or `{ published: false }` for one (both: `false`) |
| an `id` that means something | `anchor` (an id that only counts is not written) |
| text `runs`, `variants` | `text` (`[[field]]`, `**bold**`, `*italic*`), `textVariants: [ { "pt_BR": "…", "es_ES": "…" } ]` (an object a language is read too) |
| `font`, `weight` | `fontFamily` (the slug of a font the host has, else the name as written; `fonts` option), `style.typography.fontWeight` (not written when it is 400) |
| `size` | `style.typography.fontSize`: `"13px"`, another unit as written (`"4.4mm"`); read `"13pt"` is 13 too (a file writes px) |
| `lh`, `ls`, `align`, `upper` | `style.typography.lineHeight` (a number, or `1.4lh`, is written `"1.4"`: a multiplier has no unit; `em`, `%` and lengths stay), `.letterSpacing`, `.align.text` (`left`, `center`, `right`), `.textTransform: "uppercase"` |
| `color`, `fit`, `min` | `style.color.text`, `fitText`, `minFontSize` |
| `fill`, `stroke`, `strokeWidth`, `dash`, `radius` | `style.color.background`, `style.border.color`, `.width`, `.style`, `.radius` (one length, or `{ topLeft, topRight, bottomRight, bottomLeft }`) |
| group `arrange`, `justify`, `align`, `columns` | `arrange: { type: "flex", orientation, justifyContent, verticalAlignment }` or `{ type: "grid", columnCount }` (the main axis of a row is horizontal, of a stack vertical) |
| `gap`, `padding` | `style.spacing.blockGap`, `style.spacing.padding` (one length, or `{ top, right, bottom, left }`: the sides that are not 0) |
| image `src`, `attachment`, `fit`, `ratio` | `url`, `id`, `scale`, `aspectRatio` |
| verification `code`, `hint` | `{ typography: { fontSize, fontWeight, lineHeight }, color: { text } }` |

The page, the colors and the palette of the root are unchanged. `elementsToMarkup()` and `elementsFromMarkup()` (and `Design::elements_to_markup()` / `elements_from_markup()`) write and read some elements with no root block.

### The opacity of a pasted fill (0.40.7)

A path of the code of an SVG that says `fill="#3858E9" fill-opacity="0.15"` is kept with the fill `#3858E926`: `fillWithOpacity()` turns a hex color and an opacity (a number, or a percentage) into a hex with alpha, and
an alpha of the color's own is multiplied. What is not a hex color (`none`, `rgb()`, a color of the theme) is left as it is.

### The size a pasted SVG says (0.40.6)

Each side of the code of an SVG says its own size, and a host that puts it on a block keeps what was meant (`sizeLengths()`): `width="30mm"` is `30mm` (shown with its unit), `width="117"` is `117px`, `width="100%"` is a
Fill, and a side that says none, `auto`, a length that is not one (`2em`) or 0 says none: that side is as big as the viewBox (auto). Width 100% with no height is a Fill with an auto height. A drawing that is
**stored** (a signature, a picture) keeps one size in points, both sides or none (`shownSize()`, `Paths::drawing()`): mm, cm, in and pt are converted with `UNITS`, and it is kept also when it is the viewBox itself.

### The axes of a block (0.40)

A block says its position, its size and its anchor in two objects, `inline` (`start`, `width`, `mode`) and `block` (`start`, `height`, `mode`), and its `reference` at the top. `start` is **always the start edge**,
the distance from the start of the box the block is measured from (the page, its safe margin or the group); `mode` (`start`, `center`, `end`, `inset`) is only a **label** that tells a tool how to show the offset: from the center it is
`start + size/2 − total/2`, from the end `total − start − size`, computed by `axisOffset()` and written back by `axisWithOffset()`; an `inset` is the same distance from both edges: `start` is that distance and the size is the box less twice the start, written in px as it resolves (`100%` when 0): no `calc()` is written (0019, 0022), and `reanchored()` writes it again when the box changes. There is **no stretch**: a block that fills is `100%` wide or high. What is the default is **not written**:
`mode` `start`, `start` `0px`, `reference` `page`. A block has a layout (`layout.h`, `layout.v`, `layout.ref` in the model) when it says a `mode`, a `reference`, or a size that is not a plain length (`100%`); else it is a box
(`start` and its size). The size of an anchor is the `width` (the `height`), or none (a drawing is as big as its viewBox, a text as tall as its lines). A block with a layout does **not** write its box (the x, y, w, h it came to):
it is worked out when the block is drawn. Decisions 0010 and 0017.

### What a text has when it says none (0.40)

A text says none of its font size, line height and weight: it is **16 pt**, **1.5** times its size and weight **400**, and the block does not write them when they are those (`DEFAULT_FONT_SIZE`,
`DEFAULT_LINE_HEIGHT`, `DEFAULT_FONT_WEIGHT`; `Text::DEFAULT_FONT_SIZE` …). The font that is the host's default is not written either: the `defaultFont` option of `Design` (a host that has none writes every font).
A key that is absent stays absent when a block is read.

### The height of a text and its alignment (0.29, 0.30)

A text that says no height is as tall as its lines (Auto): `textAutoHeight()` / `Text::auto_height()` (decision 0004). A height (`height`, or the size of the vertical axis of its layout) makes it Fixed, and
`stretch` makes it Fill. The alignment a text takes when it says none is the host's: `textAlignOf( el, fallback )` / `Text::align( $el, $default )` take it as the second argument (decision 0005); the page keeps none.

### The vertical position of a text with a height (0.39)

A text with a height (Fixed) may say where its content goes in the box: `verticalAlign` `center` or `bottom` (top, the default, is not written). It is `style.typography.align.vertical`, next to `style.typography.align.text`, which is the horizontal one: together they are `style.typography.align { text, vertical }` (decision 0012). The content moves down by the room the lines leave times 0, 0.5 or 1 (`textVerticalOffset()` / `Text::vertical_offset()`, decision 0009), and never up. A text with no height has no room, so nothing moves.

### Key order

The attributes of every block are written with their keys in a fixed order (by code unit, in every map), so the same design gives the same bytes in both languages whatever order it was built in.

### Operations by id (0.32)

`Patch::apply( $design, $ops )` and `applyPatch( design, ops )` change a part of a design by the id of an element, for an agent that does not send the whole design: `set` (`attrs` are merged, `null` takes one away; the `id`, the `type` and the `children` are not set), `insert` (`element`, at an `index` of the page or of the group `parent`), `remove` (with what the element holds) and `move` (to the page or to a group, at an index; not into itself). All or nothing: when an operation cannot be done nothing changes and the error is `{ op, code }` with `op` its place in the list and `code` one of `unknown_id`, `duplicate_id`, `cycle`, `not_a_group`, `bad_op`, `too_many` (200 operations at most). The fixtures are in `packages/fixtures/patch.json`, read by both packages.

