# 0014 — A corner radius may be in rem

Status: accepted (0.42).

## Context

The core's border radius is written in any CSS length, `rem` among them (a pill is `50rem`). A certificate has no root font size.

## Decision

- A `radius` is a number (points), a percentage of the shorter side (0 to 50%) or a length in `rem`; `1rem` is 16 points (the CSS default), whatever the theme says. The unit the file says is the one the model keeps (as for `%`): `"50rem"` stays `"50rem"` and is drawn as 800 points, cut to half the shorter side when the corner is drawn.
- `radiusPt()` (TypeScript) and `Svg::radius()` (PHP) resolve it; `Clean` keeps `Nrem` as it is (a negative one is 0, at most 5000).
- `em` and the other relative units are not known: they are 0.
