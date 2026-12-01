/**
 * The pure geometry and checks of a drawing, with no editor and no WordPress: lengths with units, anchors (layout) and the boxes they
 * resolve to, the path of a rectangle with its corner shapes, and what SVG code may be read into paths. Shared by every editor of a
 * drawing (the certificate editor and the Draw plugin).
 */

export type Box = { x: number; y: number; w: number; h: number };

import { textAutoHeight } from './typography';

/** What the anchors need of the page: its size and its safe margin, in points. */
export type PageBox = { w: number; h: number; safe: number };

/** What the anchors need of an element: its kind, its place and its anchors. A line has no place of its own. */
export type Placeable = { type: string; x?: number; y?: number; w?: number; h?: number; vx?: number; vy?: number; vw?: number; vh?: number; layout?: Layout; lock?: number; ratio?: string; size?: unknown; lh?: number | string; runs?: Array< { text?: string; field?: string } >; text?: string; fit?: unknown };

export type CornerShape = 'round' | 'scoop' | 'bevel' | 'notch' | 'squircle';
/** The shape of the corners: one for all of them, or one for each (a corner that is not named is round). */
export type CornerShapes = CornerShape | Partial< Record< 'topLeft' | 'topRight' | 'bottomRight' | 'bottomLeft', CornerShape > >;
const CORNER_NAMES = [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ] as const;
/** The shape of the corner `i` (top left, top right, bottom right, bottom left). */
export const cornerShapeAt = ( shape: CornerShapes | undefined, i: number ): CornerShape => ( typeof shape === 'string' ? shape : shape?.[ CORNER_NAMES[ i ] ] ?? 'round' );
export type SvgPath = { d: string; fill?: string; rule?: 'nonzero' | 'evenodd' };

/** `start` is always the distance of the start edge from the start of the box (the file keeps it); the mode (start, center, end) is only how a tool shows the offset: see axisOffset(). There is no stretch: filling is a size of 100%. */
export type AxisMode = 'start' | 'center' | 'end' | 'inset';
export type Axis = { mode: AxisMode; start?: string; size?: string };
/** The box an element is anchored to: the page, its safe margin, or (inside a group) the group's own box, whose corner is 0,0. */
export type Layout = { h: Axis; v: Axis; ref?: 'page' | 'safe' | 'parent' };

export const UNITS: Record< string, number > = { pt: 1, px: 1, mm: 2.83465, cm: 28.3465, in: 72 };

/**
 * The width and height of a page as lengths in the unit that makes both round: inches, millimeters or, when neither does, points. An A4 is
 * "297mm" by "210mm" (in points it would be 841.89 by 595.28), a letter "11in" by "8.5in". Of the two units that are exact, the one with the fewest
 * decimals wins, and a tie is in; points are for a page that is round in neither.
 * The same as Page::size() in PHP.
 */
export function pageSize( w: number, h: number ): [ string, string ] {
	const round = ( n: number, d: number ) => Math.round( n * 10 ** d ) / 10 ** d;
	const text = ( n: number ) => String( round( n, 2 ) );
	let best: { digits: number; parts: [ string, string ] } | null = null;
	for ( const unit of [ 'in', 'mm' ] ) {
		const factor = UNITS[ unit ];
		const parts: string[] = [];
		let digits = 0;
		let ok = true;
		for ( const points of [ w, h ] ) {
			let found: [ number, number ] | null = null;
			for ( let d = 0; d <= 2; d++ ) {
				const value = round( points / factor, d );
				if ( Math.abs( value * factor - points ) < 0.006 ) {
					found = [ d, value ];
					break;
				}
			}
			if ( ! found ) {
				ok = false;
				break;
			}
			digits = Math.max( digits, found[ 0 ] );
			parts.push( text( found[ 1 ] ) + unit );
		}
		if ( ok && ( ! best || digits < best.digits ) ) {
			best = { digits, parts: parts as [ string, string ] };
		}
	}
	return best ? best.parts : [ `${ text( w ) }px`, `${ text( h ) }px` ];
}

/** A length in pt: "20pt", "10mm", "5%", "calc(100% - 40pt)" (terms joined by + or -), or a bare number (pt). */
export function parseLen( value: string | number | undefined, total: number ): number {
	if ( value === undefined || value === '' ) {
		return 0;
	}
	if ( typeof value === 'number' ) {
		return value;
	}
	let expr = value.trim().toLowerCase();
	const calc = /^calc\((.*)\)$/.exec( expr );
	if ( calc ) {
		expr = calc[ 1 ];
	}
	let sum = 0;
	const re = /([+-]?)\s*(-?\d*\.?\d+)\s*(pt|px|mm|cm|in|%)?/g;
	let m: RegExpExecArray | null;
	let matched = false;
	while ( ( m = re.exec( expr ) ) ) {
		matched = true;
		const n = parseFloat( m[ 2 ] ) * ( m[ 1 ] === '-' ? -1 : 1 );
		sum += m[ 3 ] === '%' ? ( n * total ) / 100 : n * ( UNITS[ m[ 3 ] || 'pt' ] || 1 );
	}
	return matched ? sum : 0;
}

/** Whether a length is valid open text. */
export function isLen( value: string ): boolean {
	const v = value.trim().toLowerCase();
	return /^-?\d*\.?\d+\s*(pt|px|mm|cm|in|%)?$/.test( v ) || /^calc\(\s*-?\d*\.?\d+\s*(pt|px|mm|cm|in|%)?(\s*[+-]\s*\d*\.?\d+\s*(pt|px|mm|cm|in|%)?)*\s*\)$/.test( v );
}

/**
 * The box an element is anchored to. Inside a group `parent` is the group's box with its corner at 0,0 (what is in a group is placed from the group's
 * top-left corner); with no parent (an element that is not in a group) it is the page.
 */
export function refBox( page: PageBox, ref?: 'page' | 'safe' | 'parent', parent?: Box ): Box {
	if ( ref === 'parent' && parent ) {
		return { x: 0, y: 0, w: parent.w, h: parent.h };
	}
	return ref === 'safe' ? { x: page.safe, y: page.safe, w: page.w - page.safe * 2, h: page.h - page.safe * 2 } : { x: 0, y: 0, w: page.w, h: page.h };
}

function resolveAxis( axis: Axis, origin: number, total: number, forced?: number ): [ number, number ] {
	const start = parseLen( axis.start, total );
	const size = forced !== undefined ? forced : parseLen( axis.size, total );
	return [ origin + start, size ];
}

/**
 * The offset a mode shows, in points, from the start edge and the size of the block in a box of `total`: from the start it is the start, from the center the distance of the
 * block's center from the box's center, from the end the distance of its end edge from the box's end. The file keeps the start; this is for the person (the same as Layout::axis_offset() in PHP).
 */
export function axisOffset( axis: Axis, size: number, total: number ): number {
	const start = parseLen( axis.start, total );
	return axis.mode === 'center' ? start + size / 2 - total / 2 : axis.mode === 'end' ? total - start - size : start;
}

const round2 = ( n: number ): number => Math.round( n * 100 ) / 100;

/** An axis that is the same distance (`v`, in px) from both edges of its box: the start is `v` and the size is the box less `v` twice, written in px as it resolves (100% when `v` is 0). The file has no calc(): when the box changes, `reanchored()` writes it again. */
export function insetAxis( v: number, total: number ): Axis {
	const d = Math.min( Math.max( 0, v ), Math.max( 0, ( total - 1 ) / 2 ) );
	return { mode: 'inset', start: `${ round2( d ) }px`, size: d === 0 ? '100%' : `${ round2( total - d * 2 ) }px` };
}

/** Whether an inset still is one: its size, as it resolves, is the box less the start twice (a size written by hand in px counts when it is). */
export function insetValid( axis: Axis, size: number, total: number ): boolean {
	return axis.mode === 'inset' && Math.abs( size - ( total - 2 * parseLen( axis.start, total ) ) ) < 0.01;
}

/** The mode to show an axis in: an inset whose size no longer is the box less the start twice is shown from the start (what it is now). */
export function shownMode( axis: Axis, size: number, total: number ): AxisMode {
	return axis.mode === 'inset' && ! insetValid( axis, size, total ) ? 'start' : axis.mode;
}

/** The axis with the start that gives the block that offset (the other way of axisOffset()), written in the unit the start had (px when it had none). */
export function axisWithOffset( axis: Axis, offset: number, size: number, total: number ): Axis {
	if ( axis.mode === 'inset' ) {
		return insetAxis( offset, total );
	}
	const start = axis.mode === 'center' ? offset + ( total - size ) / 2 : axis.mode === 'end' ? total - size - offset : offset;
	return { ...axis, start: lenLike( axis.start, start, total ) };
}

/** The axis of a block whose box changes size (its own, or the box it is measured from): the offset of its mode stays, so the start is written again. */
export function reanchored( axis: Axis, oldSize: number, newSize: number, oldTotal: number, newTotal: number ): Axis {
	return axisWithOffset( axis, axisOffset( axis, oldSize, oldTotal ), newSize, newTotal );
}

/** An element with its anchors resolved to x, y, w, h in pt (elements without anchors are returned as they are); `parent` is the box of the group it is in. */
export function resolve< T extends Placeable >( el: T, page: PageBox, parent?: Box ): T {
	const layout = ( el as { layout?: Layout } ).layout;
	if ( ! layout || el.type === 'line' ) {
		// A block that says no position (a file that writes x and y, which a block no longer reads) is at the corner: drawn, never NaN.
		const placedAt = el.type === 'line' || ( Number.isFinite( el.x ) && Number.isFinite( el.y ) ) ? el : { ...el, x: Number.isFinite( el.x ) ? el.x : 0, y: Number.isFinite( el.y ) ? el.y : 0 };
		// A text that says no height is as tall as its lines.
		return ! layout && placedAt.type === 'text' && placedAt.h === undefined ? { ...placedAt, h: textAutoHeight( placedAt ) } : placedAt;
	}
	const r = refBox( page, layout.ref, parent );
	// A drawing (svg) that says no size on an axis is as big as its viewBox (a unit of it is a point): the size is not written, only the anchors.
	const own = ( axis: Axis, size?: number ) => ( el.type === 'svg' && axis.size === undefined && size ? size : undefined );
	let [ x, w ] = resolveAxis( layout.h, r.x, r.w, own( layout.h, el.vw ?? 100 ) );
	// A text that says no size on the vertical axis is as tall as its lines (Auto): its anchors say where, not how tall.
	const ownV = el.type === 'text' && layout.v.size === undefined ? textAutoHeight( el ) : own( layout.v, el.vh ?? 100 );
	let [ y, h ] = resolveAxis( layout.v, r.y, r.h, ownV );
	const ratio = lockedRatio( el );
	const side = ratio ? lockedSide( layout ) : null;
	if ( ratio && side === 'w' ) {
		[ x, w ] = resolveAxis( layout.h, r.x, r.w, h * ratio );
	} else if ( ratio && side === 'h' ) {
		[ y, h ] = resolveAxis( layout.v, r.y, r.h, w / ratio );
	}
	return { ...el, x, y, w, h };
}

/** The width ÷ height an element keeps, if any: an image's aspect ratio setting, or the lock of other elements. */
export function lockedRatio( el: Placeable ): number | undefined {
	if ( el.type === 'image' ) {
		const parts = ( ( el as { ratio?: string } ).ratio || 'auto' ).split( '/' ).map( Number );
		return parts.length === 2 && parts[ 0 ] > 0 && parts[ 1 ] > 0 ? parts[ 0 ] / parts[ 1 ] : undefined;
	}
	const lock = ( el as { lock?: number } ).lock;
	return lock && lock > 0 ? lock : undefined;
}

/** A size that is the whole box. */
const fills = ( axis: Axis ): boolean => axis.mode === 'inset' || /^\s*100(\.0+)?\s*%\s*$/.test( axis.size ?? '' );

/**
 * Which size follows the other when the ratio is kept: the height, unless only the height fills (is 100%), then the width. Filling both axes keeps both.
 */
export function lockedSide( layout: Layout ): 'w' | 'h' | null {
	const h = fills( layout.h );
	const v = fills( layout.v );
	if ( h && v ) {
		return null;
	}
	return v ? 'w' : 'h';
}

/**
 * Writes a length back, in the unit it was written in (pt, px, mm, cm, in or %; a calc() or what has no unit becomes pt), to two decimals in that unit
 * (three in inches). px is the point (UNITS.px), so a value in px is written in px and means the same.
 */
function lenLike( previous: string | undefined, pt: number, total: number ): string {
	const unit = previous && ! /calc/i.test( previous ) ? /(pt|px|mm|cm|in|%)\s*$/i.exec( previous )?.[ 1 ].toLowerCase() : undefined;
	const round = ( n: number, digits = 2 ) => Math.round( n * 10 ** digits ) / 10 ** digits;
	if ( unit === '%' ) {
		return `${ round( ( pt / total ) * 100 ) }%`;
	}
	if ( unit && unit !== 'pt' && unit !== 'px' && UNITS[ unit ] ) {
		return `${ round( pt / UNITS[ unit ], unit === 'in' ? 3 : 2 ) }${ unit }`;
	}
	return `${ round( pt ) }px`;
}

function axisFrom( axis: Axis, pos: number, size: number, origin: number, total: number ): Axis {
	if ( axis.mode === 'inset' ) {
		// Still the same distance from both edges: an inset again; otherwise it is from the start, as it is now.
		const at = pos - origin;
		return Math.abs( at - ( total - size - at ) ) < 0.01 ? insetAxis( at, total ) : { mode: 'start', start: `${ round2( at ) }px`, size: `${ round2( size ) }px` };
	}
	return { ...axis, start: lenLike( axis.start, pos - origin, total ), size: lenLike( axis.size, size, total ) };
}

/** The anchors that put an element at a box (after dragging or resizing on the canvas). */
export function layoutFrom( layout: Layout, b: Box, page: PageBox, parent?: Box ): Layout {
	const r = refBox( page, layout.ref, parent );
	return { ...layout, h: axisFrom( layout.h, b.x, b.w, r.x, r.w ), v: axisFrom( layout.v, b.y, b.h, r.y, r.h ) };
}

/** An element placed at a box: absolute elements take the numbers, anchored ones update their anchors. */
export function placed< T extends Placeable >( stored: T, b: Box, page: PageBox, parent?: Box ): T {
	const layout = ( stored as { layout?: Layout } ).layout;
	if ( stored.type === 'line' ) {
		return stored;
	}
	if ( ! layout ) {
		// A text with no height that is only moved or made wider keeps none: it is as tall as its lines.
		if ( stored.type === 'text' && stored.h === undefined && Math.abs( b.h - textAutoHeight( stored ) ) < 0.005 ) {
			return { ...stored, x: b.x, y: b.y, w: b.w };
		}
		return { ...stored, x: b.x, y: b.y, w: b.w, h: b.h };
	}
	const next = layoutFrom( layout, b, page, parent );
	// An Auto text (no size on its vertical axis) keeps it so when its height is still its lines'.
	if ( stored.type === 'text' && layout.v.size === undefined && Math.abs( b.h - textAutoHeight( stored ) ) < 0.005 ) {
		delete next.v.size;
	}
	// A drawing that says no size on an axis keeps it so when it is only moved: the size it has is still its viewBox's.
	if ( stored.type === 'svg' ) {
		( [ [ 'h', 'w', stored.vw ], [ 'v', 'h', stored.vh ] ] as const ).forEach( ( [ axis, side, own ] ) => {
			if ( layout[ axis ].size === undefined && own && Math.abs( b[ side ] - own ) < 0.005 ) {
				delete next[ axis ].size;
			}
		} );
	}
	return { ...stored, layout: next };
}


/**
 * A corner radius in points: a number is points, "25%" is that share of the shorter side (0 to 50%: 50% makes a pill or a circle), "2rem" is 16 points for each rem
 * (the CSS default: a page has no root font size; a radius larger than half the shorter side is cut to it when the corner is drawn). Anything else is 0.
 * The same as Svg::radius() in PHP.
 */
export const REM = 16;
export function radiusPt( value: number | string | undefined, w: number, h: number ): number {
	if ( typeof value === 'string' ) {
		const m = /^\s*(-?\d*\.?\d+)\s*(%|rem)\s*$/i.exec( value );
		if ( ! m ) {
			return 0;
		}
		return m[ 2 ] === '%' ? ( Math.max( 0, Math.min( Number( m[ 1 ] ), 50 ) ) / 100 ) * Math.min( w, h ) : Math.max( 0, Number( m[ 1 ] ) ) * REM;
	}
	return typeof value === 'number' && Number.isFinite( value ) ? value : 0;
}

/**
 * A rectangle's outline as an SVG path, with each corner drawn in a shape like
 * CSS corner-shape (round, scoop, bevel, notch, squircle). A path, so the PDF
 * draws exactly what the editor shows. Radii: [top-left, top-right,
 * bottom-right, bottom-left], clamped to half the shorter side.
 */
export function rectPath( x: number, y: number, w: number, h: number, radius: Array< number | string > = [], shape: CornerShapes = 'round' ): string {
	const r = [ 0, 1, 2, 3 ].map( ( i ) => Math.max( 0, Math.min( radiusPt( radius[ i ], w, h ), w / 2, h / 2 ) ) );
	const f = ( n: number ) => Math.round( n * 100 ) / 100;
	// Corner points and the directions along the edges into and out of each corner.
	const corners = [
		{ c: [ x, y ], in: [ 0, 1 ], out: [ 1, 0 ] }, // top-left: coming up the left edge, leaving right.
		{ c: [ x + w, y ], in: [ -1, 0 ], out: [ 0, 1 ] },
		{ c: [ x + w, y + h ], in: [ 0, -1 ], out: [ -1, 0 ] },
		{ c: [ x, y + h ], in: [ 1, 0 ], out: [ 0, -1 ] },
	];
	let d = '';
	corners.forEach( ( { c, in: din, out }, i ) => {
		const rr = r[ i ];
		const start = [ c[ 0 ] + din[ 0 ] * rr, c[ 1 ] + din[ 1 ] * rr ];
		const end = [ c[ 0 ] + out[ 0 ] * rr, c[ 1 ] + out[ 1 ] * rr ];
		d += ( i === 0 ? 'M' : 'L' ) + `${ f( start[ 0 ] ) } ${ f( start[ 1 ] ) }`;
		if ( ! rr ) {
			return;
		}
		switch ( cornerShapeAt( shape, i ) ) {
			case 'scoop':
				d += `A${ f( rr ) } ${ f( rr ) } 0 0 0 ${ f( end[ 0 ] ) } ${ f( end[ 1 ] ) }`;
				break;
			case 'bevel':
				d += `L${ f( end[ 0 ] ) } ${ f( end[ 1 ] ) }`;
				break;
			case 'notch': {
				const inner = [ start[ 0 ] + end[ 0 ] - c[ 0 ], start[ 1 ] + end[ 1 ] - c[ 1 ] ];
				d += `L${ f( inner[ 0 ] ) } ${ f( inner[ 1 ] ) }L${ f( end[ 0 ] ) } ${ f( end[ 1 ] ) }`;
				break;
			}
			case 'squircle': {
				const k = 0.18;
				const c1 = [ c[ 0 ] + ( start[ 0 ] - c[ 0 ] ) * k, c[ 1 ] + ( start[ 1 ] - c[ 1 ] ) * k ];
				const c2 = [ c[ 0 ] + ( end[ 0 ] - c[ 0 ] ) * k, c[ 1 ] + ( end[ 1 ] - c[ 1 ] ) * k ];
				d += `C${ f( c1[ 0 ] ) } ${ f( c1[ 1 ] ) } ${ f( c2[ 0 ] ) } ${ f( c2[ 1 ] ) } ${ f( end[ 0 ] ) } ${ f( end[ 1 ] ) }`;
				break;
			}
			default:
				d += `A${ f( rr ) } ${ f( rr ) } 0 0 1 ${ f( end[ 0 ] ) } ${ f( end[ 1 ] ) }`;
		}
	} );
	return d + 'Z';
}

/**
 * SVG is kept as fields, like the wp_kses() lists themes use for their icons
 * but stricter: a viewBox size and paths with path data, a fill and a fill
 * rule. Pasted code is read into those fields; groups are unwrapped (their
 * fill goes to their paths); strokes, other shapes, styles, scripts, links
 * and embedded content are dropped. The server checks the fields again.
 */

/** What an SVG may be: the numbers of includes/signer.php (SVG_MAX_*), kept in step with it. */
export const SVG_LIMITS = { bytes: 524288, paths: 50, pathData: 100000, viewBox: 5000 };

/**
 * The most characters of a path's data in a picture (a signature, a community logo): what the server keeps for those (`Paths::MAX_DATA`). An SVG element of a
 * template takes `SVG_LIMITS.pathData` (`Clean::SVG_PATH_DATA`): a detailed logo is a path of tens of thousands of characters.
 */
export const PICTURE_PATH_DATA = 20000;

/** What to do with the data of a path: nothing (it has none), leave it out (too long, or not made of path commands and numbers) or keep it. */
export function pathVerdict( d: string, limit: number = SVG_LIMITS.pathData ): 'empty' | 'too-long' | 'not-data' | 'ok' {
	if ( ! d ) {
		return 'empty';
	}
	return d.length > limit ? 'too-long' : isPathData( d ) ? 'ok' : 'not-data';
}

/**
 * Whether SVG code may even be read: not big, and with no DTD or entity (expansion bombs), style sheet instruction, script or
 * event handler. None of these is ever read (only paths are), a file that carries them is not taken for a signature at all.
 */
export function svgCodeAllowed( code: string ): boolean {
	return code.length <= SVG_LIMITS.bytes && ! /<!(DOCTYPE|ENTITY)|<\?xml-stylesheet|<\s*script|\son[a-z]+\s*=/i.test( code );
}

/** Path data: only path commands and numbers, starting with a move. */
export function isPathData( d: string ): boolean {
	return /^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s+-]*$/.test( d ) && /^\s*[Mm]/.test( d );
}

/** A fill: a hex/rgb color, none, currentColor or a $variable. */
export function isFill( value: string ): boolean {
	return /^(none|currentcolor|#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|\$[a-z0-9_-]+)$/i.test( value.trim() );
}

/**
 * The size the code of an SVG says it is shown at: its `width` and `height` attributes, when they are a usable length (more than 0 and within the limits): a number or a length in px, pt, mm, cm or in,
 * in the model's unit (a pixel is a point, as in every length: `UNITS`). Both or none. It is kept also when it is the viewBox itself: the person who pasted it gave those numbers.
 * A percentage, em, rem, vw, `auto`... has no size of its own: null, and the viewBox decides.
 */
export function shownSize( width: string | null, height: string | null, vw: number, vh: number ): { w: number; h: number } | null {
	const size = ( value: string | null ) => {
		const given = /^\s*(\d*\.?\d+)\s*(px|pt|mm|cm|in)?\s*$/i.exec( value || '' );
		return given ? Math.round( Number( given[ 1 ] ) * ( UNITS[ ( given[ 2 ] || 'px' ).toLowerCase() ] ?? 1 ) * 1e8 ) / 1e8 : 0;
	};
	const w = size( width );
	const h = size( height );
	return w > 0 && h > 0 && w <= SVG_LIMITS.viewBox && h <= SVG_LIMITS.viewBox && vw > 0 && vh > 0 ? { w, h } : null;
}

/**
 * A `fill` with the `fill-opacity` of the code: a hex color (#rgb, #rgba, #rrggbb, #rrggbbaa) becomes a hex with alpha (`#3858E9` at `0.15` is `#3858E926`; with an alpha of its own the two multiply). The
 * opacity is a number from 0 to 1 or a percentage (more than 1 is 1). What is not a hex color (`none`, `rgb()`, a color of the theme) or an opacity that is not one is left as it is.
 */
export function fillWithOpacity( fill: string, opacity: string | null ): string {
	const given = /^\s*(\d*\.?\d+)\s*(%)?\s*$/.exec( opacity || '' );
	const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec( fill.trim() );
	if ( ! given || ! hex ) {
		return fill;
	}
	const alpha = Math.min( 1, Number( given[ 1 ] ) / ( given[ 2 ] ? 100 : 1 ) );
	let digits = hex[ 1 ];
	if ( digits.length <= 4 ) {
		digits = digits.replace( /./g, ( c ) => c + c );
	}
	const own = digits.length === 8 ? parseInt( digits.slice( 6 ), 16 ) / 255 : 1;
	const value = Math.round( alpha * own * 255 );
	if ( value >= 255 ) {
		return '#' + digits.slice( 0, 6 );
	}
	const text = value.toString( 16 ).padStart( 2, '0' );
	return '#' + digits.slice( 0, 6 ) + ( /[A-F]/.test( digits ) ? text.toUpperCase() : text );
}

/**
 * What each side of an SVG's code says, as the length it is: `width="30mm"` is "30mm", `width="117"` is "117px", `width="100%"` is "100%" (a Fill). A side that says none, `auto`, a length
 * that is not one (`2em`) or 0 says none: that side is as big as the viewBox. Each side is its own (a width 100% with no height is a Fill with an auto height), and the unit is kept: it is
 * shown as it was written, and `shownSize()` is the same in points for a drawing that is stored.
 */
export function sizeLengths( width: string | null, height: string | null ): { width?: string; height?: string } {
	const side = ( value: string | null ): string | undefined => {
		const given = /^\s*(\d*\.?\d+)\s*(px|pt|mm|cm|in|%)?\s*$/i.exec( value || '' );
		if ( ! given || ! ( Number( given[ 1 ] ) > 0 ) ) {
			return undefined;
		}
		const number = String( Math.round( Number( given[ 1 ] ) * 1e8 ) / 1e8 );
		return number + ( given[ 2 ] || 'px' ).toLowerCase();
	};
	const w = side( width );
	const h = side( height );
	return { ...( w ? { width: w } : {} ), ...( h ? { height: h } : {} ) };
}

/**
 * Reads SVG code into fields; returns the viewBox size and the paths, or null. A path that is too long (`options.pathData`, `SVG_LIMITS.pathData` by default), that is
 * not path data, or that is past the 50th, is left out: `skipped` says how many, so a drawing that lost some does not look whole.
 */
export function sanitizeSvg( code: string, options: { pathData?: number } = {} ): { vx?: number; vy?: number; vw: number; vh: number; w?: number; h?: number; width?: string; height?: string; paths: SvgPath[]; skipped?: number } | null {
	const text = code.trim();
	if ( ! svgCodeAllowed( text ) ) {
		return null;
	}
	// A DOMParser document is inert: no script runs, nothing loads, it is never attached to the page. Only paths are read from it.
	const doc = new DOMParser().parseFromString( /^<svg[\s>]/i.test( text ) ? text : `<svg xmlns="http://www.w3.org/2000/svg">${ text }</svg>`, 'image/svg+xml' );
	const root = doc.documentElement;
	if ( ! root || root.nodeName.toLowerCase() !== 'svg' || doc.querySelector( 'parsererror' ) ) {
		return null;
	}
	const inherited = ( node: globalThis.Element, name: string ): string | null => {
		for ( let n: globalThis.Element | null = node; n; n = n.parentElement ) {
			if ( n.getAttribute( name ) ) {
				return n.getAttribute( name );
			}
		}
		return null;
	};
	const paths: SvgPath[] = [];
	let skipped = 0;
	for ( const node of Array.from( root.getElementsByTagName( 'path' ) ) ) {
		const d = ( node.getAttribute( 'd' ) || '' ).trim().replace( /\s+/g, ' ' );
		const verdict = pathVerdict( d, options.pathData ?? SVG_LIMITS.pathData );
		if ( verdict === 'empty' ) {
			continue;
		}
		if ( verdict !== 'ok' || paths.length >= SVG_LIMITS.paths ) {
			skipped++;
			continue;
		}
		const colour = inherited( node, 'fill' );
		// A fill-opacity makes a hex color a hex with alpha.
		const fill = colour ? fillWithOpacity( colour, inherited( node, 'fill-opacity' ) ) : colour;
		const rule = inherited( node, 'fill-rule' );
		paths.push( { d, ...( fill && isFill( fill ) && fill.toLowerCase() !== 'currentcolor' ? { fill } : {} ), ...( rule === 'evenodd' ? { rule: 'evenodd' as const } : {} ) } );
	}
	if ( ! paths.length ) {
		return null;
	}
	const box = ( root.getAttribute( 'viewBox' ) || '' ).split( /[\s,]+/ ).map( Number );
	const vw = box.length === 4 && box[ 2 ] > 0 ? box[ 2 ] : Number( root.getAttribute( 'width' ) ) || 100;
	const vh = box.length === 4 && box[ 3 ] > 0 ? box[ 3 ] : Number( root.getAttribute( 'height' ) ) || 100;
	// A drawing of any size is not a signature: the server refuses it too.
	if ( ! ( vw > 0 && vh > 0 && vw <= SVG_LIMITS.viewBox && vh <= SVG_LIMITS.viewBox ) ) {
		return null;
	}
	// The size the code says it is shown at (its width and height, in pixels or with no unit) is kept, also when it is the viewBox itself (decision 0010).
	const shown = shownSize( root.getAttribute( 'width' ), root.getAttribute( 'height' ), vw, vh );
	// The origin of the viewBox, when it is not 0 0.
	const vx = box.length === 4 && Number.isFinite( box[ 0 ] ) && Math.abs( box[ 0 ] ) <= SVG_LIMITS.viewBox ? box[ 0 ] : 0;
	const vy = box.length === 4 && Number.isFinite( box[ 1 ] ) && Math.abs( box[ 1 ] ) <= SVG_LIMITS.viewBox ? box[ 1 ] : 0;
	return { ...( vx ? { vx } : {} ), ...( vy ? { vy } : {} ), vw, vh, ...( shown ?? {} ), ...sizeLengths( root.getAttribute( 'width' ), root.getAttribute( 'height' ) ), paths, ...( skipped ? { skipped } : {} ) };
}


/** A guide the canvas draws while something moves: an alignment line, or the gap of an equal spacing. */
export type Guide =
	| { axis: 'x' | 'y'; at: number; kind?: 'align' }
	| { axis: 'x' | 'y'; kind: 'gap'; from: number; to: number; cross: number };

/**
 * Snaps a moving box to the page (its edges, safe margin and centre) and to the other boxes (edges, centres and equal spacing).
 *
 * @param moving    The box being moved.
 * @param page      The page.
 * @param others    The boxes it may snap to.
 * @param threshold How near it must be, in points.
 * @return The offset to apply and the guides to draw.
 */
export function snap( moving: Box, page: PageBox, others: Box[], threshold: number ): { dx: number; dy: number; guides: Guide[] } {
	const { w, h, safe } = page;
	const xs = [ 0, safe, w / 2, w - safe, w ];
	const ys = [ 0, safe, h / 2, h - safe, h ];
	for ( const b of others ) {
		xs.push( b.x, b.x + b.w / 2, b.x + b.w );
		ys.push( b.y, b.y + b.h / 2, b.y + b.h );
	}
	const best = ( targets: number[], edges: number[] ) => {
		let found: { delta: number; at: number } | null = null;
		for ( const edge of edges ) {
			for ( const t of targets ) {
				const delta = t - edge;
				if ( Math.abs( delta ) <= threshold && ( ! found || Math.abs( delta ) < Math.abs( found.delta ) ) ) {
					found = { delta, at: t };
				}
			}
		}
		return found;
	};

	// Equal spacing along one axis, against neighbours that overlap the moving box on the other axis: centred between the nearest one on
	// each side, or repeating the gap between the nearest neighbour and the one past it.
	const spacing = ( axis: 'x' | 'y' ) => {
		const pos = axis === 'x' ? 'x' : 'y';
		const size = axis === 'x' ? 'w' : 'h';
		const cpos = axis === 'x' ? 'y' : 'x';
		const csize = axis === 'x' ? 'h' : 'w';
		const overlaps = ( b: Box ) => b[ cpos ] < moving[ cpos ] + moving[ csize ] && b[ cpos ] + b[ csize ] > moving[ cpos ];
		const row = others.filter( overlaps );
		const before = row.filter( ( b ) => b[ pos ] + b[ size ] <= moving[ pos ] + threshold ).sort( ( a, b ) => b[ pos ] + b[ size ] - ( a[ pos ] + a[ size ] ) );
		const after = row.filter( ( b ) => b[ pos ] >= moving[ pos ] + moving[ size ] - threshold ).sort( ( a, b ) => a[ pos ] - b[ pos ] );
		const cross = ( b: Box ) => ( Math.max( b[ cpos ], moving[ cpos ] ) + Math.min( b[ cpos ] + b[ csize ], moving[ cpos ] + moving[ csize ] ) ) / 2;
		const candidates: { delta: number; gaps: Guide[] }[] = [];
		const L = before[ 0 ];
		const R = after[ 0 ];
		if ( L && R ) {
			const target = ( L[ pos ] + L[ size ] + R[ pos ] - moving[ size ] ) / 2;
			candidates.push( {
				delta: target - moving[ pos ],
				gaps: [
					{ axis, kind: 'gap', from: L[ pos ] + L[ size ], to: target, cross: cross( L ) },
					{ axis, kind: 'gap', from: target + moving[ size ], to: R[ pos ], cross: cross( R ) },
				],
			} );
		}
		if ( L && before[ 1 ] ) {
			const gap = L[ pos ] - ( before[ 1 ][ pos ] + before[ 1 ][ size ] );
			const target = L[ pos ] + L[ size ] + gap;
			candidates.push( {
				delta: target - moving[ pos ],
				gaps: [
					{ axis, kind: 'gap', from: before[ 1 ][ pos ] + before[ 1 ][ size ], to: L[ pos ], cross: cross( before[ 1 ] ) },
					{ axis, kind: 'gap', from: L[ pos ] + L[ size ], to: target, cross: cross( L ) },
				],
			} );
		}
		if ( R && after[ 1 ] ) {
			const gap = after[ 1 ][ pos ] - ( R[ pos ] + R[ size ] );
			const target = R[ pos ] - gap - moving[ size ];
			candidates.push( {
				delta: target - moving[ pos ],
				gaps: [
					{ axis, kind: 'gap', from: target + moving[ size ], to: R[ pos ], cross: cross( R ) },
					{ axis, kind: 'gap', from: R[ pos ] + R[ size ], to: after[ 1 ][ pos ], cross: cross( after[ 1 ] ) },
				],
			} );
		}
		return candidates.filter( ( c ) => Math.abs( c.delta ) <= threshold && c.gaps.every( ( g ) => 'to' in g && g.to - g.from >= 2 ) ).sort( ( a, b ) => Math.abs( a.delta ) - Math.abs( b.delta ) )[ 0 ] || null;
	};

	const fx = best( xs, [ moving.x, moving.x + moving.w / 2, moving.x + moving.w ] );
	const fy = best( ys, [ moving.y, moving.y + moving.h / 2, moving.y + moving.h ] );
	const sx = spacing( 'x' );
	const sy = spacing( 'y' );
	const guides: Guide[] = [];
	let dx = 0;
	let dy = 0;
	if ( sx && ( ! fx || Math.abs( sx.delta ) <= Math.abs( fx.delta ) ) ) {
		dx = sx.delta;
		guides.push( ...sx.gaps );
	} else if ( fx ) {
		dx = fx.delta;
		guides.push( { axis: 'x', at: fx.at } );
	}
	if ( sy && ( ! fy || Math.abs( sy.delta ) <= Math.abs( fy.delta ) ) ) {
		dy = sy.delta;
		guides.push( ...sy.gaps );
	} else if ( fy ) {
		dy = fy.delta;
		guides.push( { axis: 'y', at: fy.at } );
	}
	return { dx, dy, guides };
}

/**
 * A box resized by a handle (n, ne, e, se, s, sw, w, nw), like vector apps: `keepRatio` (Shift) keeps the proportions and `fromCenter`
 * (Alt/Option) resizes from the centre, the opposite side moving too. Never smaller than 4 points.
 */
export function resizeBox( origin: Box, handle: string, dx: number, dy: number, keepRatio: boolean, fromCenter = false ): Box {
	const k = fromCenter ? 2 : 1;
	let { x, y, w, h } = origin;
	if ( handle.includes( 'e' ) ) {
		w = Math.max( 4, w + dx * k );
	}
	if ( handle.includes( 's' ) ) {
		h = Math.max( 4, h + dy * k );
	}
	if ( handle.includes( 'w' ) ) {
		const nw = Math.max( 4, w - dx * k );
		x += w - nw;
		w = nw;
	}
	if ( handle.includes( 'n' ) ) {
		const nh = Math.max( 4, h - dy * k );
		y += h - nh;
		h = nh;
	}
	if ( keepRatio && origin.w && origin.h ) {
		const ratio = origin.w / origin.h;
		if ( handle === 'n' || handle === 's' ) {
			w = h * ratio;
		} else {
			h = w / ratio;
		}
		// The side opposite the handle stays put (or the centre, below).
		if ( handle.includes( 'n' ) ) {
			y = origin.y + origin.h - h;
		}
		if ( handle.includes( 'w' ) ) {
			x = origin.x + origin.w - w;
		}
		if ( handle === 'n' || handle === 's' ) {
			x = origin.x + ( origin.w - w ) / 2;
		} else if ( handle === 'e' || handle === 'w' ) {
			y = origin.y + ( origin.h - h ) / 2;
		}
	}
	if ( fromCenter ) {
		x = origin.x + ( origin.w - w ) / 2;
		y = origin.y + ( origin.h - h ) / 2;
	}
	return { x, y, w, h };
}

/** How a group places what is in it: free (each element by its own place and anchors), in a row, in a stack, or in a grid (as the core's Group variations). */
export type Arrange = 'free' | 'row' | 'stack' | 'grid';
export type FlowGroup = { w: number; h: number; arrange?: Arrange; gap?: number; padding?: Padding; justify?: 'start' | 'center' | 'end' | 'between'; align?: 'start' | 'center' | 'end' | 'stretch'; columns?: number };
export type FlowItem = { w: number; h: number; grow?: number };
/** The padding of a group: one length for the four sides, or the sides that are said (what is not said is 0), as the core's `style.spacing.padding`. */
export type Padding = number | { top?: number; right?: number; bottom?: number; left?: number };
/** The four sides of a padding, each 0 or more. The same as Flow::sides() in PHP. */
export function paddingSides( padding: Padding | undefined ): { top: number; right: number; bottom: number; left: number } {
	const side = ( n: unknown ) => ( typeof n === 'number' && Number.isFinite( n ) ? Math.max( 0, n ) : 0 );
	if ( padding && typeof padding === 'object' ) {
		return { top: side( padding.top ), right: side( padding.right ), bottom: side( padding.bottom ), left: side( padding.left ) };
	}
	const n = side( padding );
	return { top: n, right: n, bottom: n, left: n };
}

/**
 * The boxes (x, y, w, h from the group's corner) of what is in a row, a stack or a grid.
 * Row and stack: one after the other along the main axis (the width of a row, the height of a stack) inside the padding, with `gap` between them. `justify`
 * spreads them along it (start, center, end, or between, with the room that is left between them); an element with `grow` shares the room that is left with the others
 * that grow, and then there is nothing to justify. `align` puts them on the cross axis (start, center, end, or stretch to the whole).
 * Grid: `columns` columns of the same width (the width inside the padding, less the gaps, shared), each element in the next cell, as wide as its cell and as high as
 * itself; a row of the grid is as high as its highest element. The group keeps its size.
 */
export function flowBoxes( group: FlowGroup, items: FlowItem[] ): Box[] {
	const pad = paddingSides( group.padding );
	const gap = Math.max( 0, group.gap || 0 );
	if ( group.arrange === 'grid' ) {
		const columns = Math.max( 1, Math.floor( group.columns || 2 ) );
		const cell = Math.max( 0, ( group.w - pad.left - pad.right - gap * ( columns - 1 ) ) / columns );
		const out: Box[] = [];
		let y = pad.top;
		for ( let start = 0; start < items.length; start += columns ) {
			const row = items.slice( start, start + columns );
			const high = Math.max( 0, ...row.map( ( it ) => it.h ) );
			row.forEach( ( it, i ) => out.push( { x: pad.left + i * ( cell + gap ), y, w: cell, h: group.align === 'stretch' ? high : it.h } ) );
			y += high + gap;
		}
		return out;
	}
	const row = group.arrange !== 'stack';
	// The padding at the start and at the end of the main axis (left and right of a row, top and bottom of a stack) and of the cross axis.
	const [ mainStart, mainEnd, crossStart, crossEnd ] = row ? [ pad.left, pad.right, pad.top, pad.bottom ] : [ pad.top, pad.bottom, pad.left, pad.right ];
	const main = Math.max( 0, ( row ? group.w : group.h ) - mainStart - mainEnd );
	const cross = Math.max( 0, ( row ? group.h : group.w ) - crossStart - crossEnd );
	const along = ( it: FlowItem ) => ( row ? it.w : it.h );
	const across = ( it: FlowItem ) => ( row ? it.h : it.w );
	const sum = items.reduce( ( n, it ) => n + along( it ), 0 ) + gap * Math.max( 0, items.length - 1 );
	const left = main - sum;
	const grows = items.reduce( ( n, it ) => n + Math.max( 0, it.grow || 0 ), 0 );
	const room = left > 0 && grows > 0 ? left : 0;
	const free = grows > 0 && left > 0 ? 0 : Math.max( 0, left );
	let at = group.justify === 'center' ? free / 2 : group.justify === 'end' ? free : 0;
	const between = group.justify === 'between' && items.length > 1 ? free / ( items.length - 1 ) : 0;
	return items.map( ( it ) => {
		const length = along( it ) + ( room ? ( room * Math.max( 0, it.grow || 0 ) ) / grows : 0 );
		const thick = group.align === 'stretch' ? cross : across( it );
		const place = group.align === 'center' ? ( cross - thick ) / 2 : group.align === 'end' ? cross - thick : 0;
		const m = mainStart + at;
		const c = crossStart + place;
		at += length + gap + between;
		return row ? { x: m, y: c, w: length, h: thick } : { x: c, y: m, w: thick, h: length };
	} );
}

/**
 * What is in a group with its places resolved (x, y, w, h from the group's corner): in a row or a stack the flow places them (hidden ones take no room), in a
 * free group each by its own place or anchors, to the size of the group.
 */
/** What a group says that the texts in it inherit: the typography and the alignment of the text (`textAlign`: a group's `align` is the flow's). */
export type TextStyle = { font?: string; weight?: number; size?: number | string; color?: string; lh?: number | string; ls?: number | string; upper?: boolean; textAlign?: 'left' | 'center' | 'right' };
const INHERITED = [ 'font', 'weight', 'size', 'color', 'lh', 'ls', 'upper' ] as const;

/**
 * What is in a group with the typography it inherits: a text takes what it does not say from its group (its `align` from the group's `textAlign`), and a group in it too, to pass it on
 * (its own `textAlign`); what an element says stays, and the other blocks have none. The same as Svg::inherit_text() in PHP.
 */
export function inheritText< T extends { type?: string } >( group: TextStyle, children: T[] ): T[] {
	const given = INHERITED.filter( ( key ) => group[ key ] !== undefined );
	if ( ! given.length && group.textAlign === undefined ) {
		return children;
	}
	return children.map( ( el ) => {
		// A drawing (an svg, a signature) takes only the color (the one its paths that say currentColor are), when it has none of its own: none, empty or currentColor. An explicit none (#00000000) is its own.
		if ( el.type === 'svg' || el.type === 'signature' ) {
			const own = ( el as { color?: string | null } ).color;
			const unset = own === undefined || own === null || own === '' || /^currentcolor$/i.test( own );
			return group.color !== undefined && unset ? { ...el, color: group.color } : el;
		}
		if ( el.type !== 'text' && el.type !== 'group' ) {
			return el;
		}
		const own = el as Record< string, unknown >;
		const next: Record< string, unknown > = { ...own };
		for ( const key of given ) {
			if ( own[ key ] === undefined ) {
				next[ key ] = group[ key ];
			}
		}
		const alignKey = el.type === 'text' ? 'align' : 'textAlign';
		if ( group.textAlign !== undefined && own[ alignKey ] === undefined ) {
			next[ alignKey ] = group.textAlign;
		}
		return next as T;
	} );
}

export function placeChildren< T extends Placeable & { hidden?: unknown; grow?: number } >( group: FlowGroup & TextStyle, children: T[] ): T[] {
	children = inheritText( group, children );
	if ( group.arrange === 'row' || group.arrange === 'stack' || group.arrange === 'grid' ) {
		// What is hidden in both places takes no room; what is hidden in one only (an object) is placed: the host says the place first (inContext).
		const shown = children.filter( ( el ) => el.hidden !== true );
		// The flow places by the size of what is in it. A block that says its size in its anchors (a center offset, from the end, a percentage: it has a layout and no `w` and `h`)
		// has the size they say in the box of the group (resolve), so it is not 0 by 0.
		const inner = { w: group.w, h: group.h, safe: 0 };
		const sized = ( el: T ): T => ( ( el as { layout?: Layout } ).layout ? resolve( el, inner, { x: 0, y: 0, w: group.w, h: group.h } ) : el );
		const boxes = flowBoxes( group, shown.map( ( el ) => {
			const own = sized( el );
			return { w: own.w || 0, h: own.h || ( own.type === 'text' ? textAutoHeight( own ) : 0 ), grow: el.grow };
		} ) );
		return children.map( ( el ) => {
			const at = shown.indexOf( el );
			return at < 0 ? el : { ...el, ...boxes[ at ] };
		} );
	}
	const inner = { w: group.w, h: group.h, safe: 0 };
	return children.map( ( el ) => resolve( el, inner, { x: 0, y: 0, w: group.w, h: group.h } ) );
}

/**
 * A color with its opacity as an opaque color and one alpha: the alpha of the color (`#rrggbbaa`, `#rgba`, `rgba()` or `rgb(r g b / a)`) times the opacity, from 0 to 1 and rounded to 4 decimals. The color is returned
 * with no alpha (`rgb(r,g,b)` for the functional forms; a hex keeps its digits), so a renderer that replaces the alpha instead of multiplying it (php-svg-lib in a PDF) is given one number. `none`, `transparent` and
 * an opacity of 0 are `none`; any other color (a name, `currentColor`) is kept as it is. The same as Svg::paint() in PHP.
 */
export function paint( color: string, opacity: number ): { color: string; opacity: number } {
	const op = Math.min( 1, Math.max( 0, Number.isFinite( opacity ) ? opacity : 1 ) );
	const text = ( color || '' ).trim();
	if ( op === 0 || text === '' || /^(none|transparent)$/i.test( text ) ) {
		return { color: 'none', opacity: 1 };
	}
	let rgb = text;
	let alpha = 1;
	const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec( text );
	if ( hex ) {
		let digits = hex[ 1 ];
		if ( digits.length <= 4 ) {
			digits = digits.replace( /./g, ( c ) => c + c );
		}
		rgb = '#' + digits.slice( 0, 6 );
		alpha = digits.length === 8 ? parseInt( digits.slice( 6 ), 16 ) / 255 : 1;
	} else {
		const fn = /^rgba?\(\s*([^)]*)\)$/i.exec( text );
		const parts = fn ? fn[ 1 ].split( /\s*[,/]\s*|\s+/ ).filter( Boolean ) : [];
		if ( parts.length >= 3 && parts.slice( 0, 3 ).every( ( p ) => /^-?\d*\.?\d+%?$/.test( p ) ) ) {
			rgb = `rgb(${ parts.slice( 0, 3 ).join( ',' ) })`;
			const given = parts[ 3 ] === undefined ? null : /^(\d*\.?\d+)(%)?$/.exec( parts[ 3 ] );
			if ( given ) {
				alpha = Math.min( 1, Number( given[ 1 ] ) / ( given[ 2 ] ? 100 : 1 ) );
			}
		}
	}
	return { color: rgb, opacity: Math.round( alpha * op * 1e4 ) / 1e4 };
}
