/**
 * The line height and the letter spacing of a text, which may have a unit. A number is the line height a multiplier of the font size (1.5),
 * the letter spacing points. A text is a length with its unit: `lh` (a multiplier, the line height's own), `em` (the font size: 1.4em is 1.4, 0.05em is 5%), `%` (of the font size), px, pt, mm, cm, in; with no unit a letter
 * spacing is a percentage and a line height a multiplier. The same as `Text` in PHP.
 */
import { UNITS } from './geometry';

export type TextLength = number | string;
export const LINE_HEIGHT_UNITS = [ 'lh', 'em', '%', 'px', 'mm', 'cm', 'in' ] as const;
export const LETTER_SPACING_UNITS = [ '%', 'em', 'px', 'mm', 'cm', 'in' ] as const;

const PARSE = /^\s*(-?\d*\.?\d+)\s*(lh|em|%|px|pt|mm|cm|in)?\s*$/i;

/** A text length as a number and its unit ('' when it has none); null when it is not a length. */
export function parseTextLength( value: unknown ): { n: number; unit: string } | null {
	const m = typeof value === 'string' ? PARSE.exec( value ) : null;
	return m ? { n: Number( m[ 1 ] ), unit: ( m[ 2 ] || '' ).toLowerCase() } : null;
}

const FONT_SIZE = /^\s*(\d*\.?\d+)\s*(px|pt|mm|cm|in)?\s*$/i;

/** The units a font size may be written in (a number is points). */
export const FONT_SIZE_UNITS = [ 'px', 'mm', 'cm', 'in' ] as const;

/** What a text has when it says none (decision 0010): 16 pt (px) and 1.5 times its size; the file does not write them. */
export const DEFAULT_FONT_SIZE = 16;
export const DEFAULT_LINE_HEIGHT = 1.5;
/** The weight a text has when it says none: the file does not write it. */
export const DEFAULT_FONT_WEIGHT = 400;

/**
 * A font size in points: a number is points, a text is a length with its unit (`12.5pt`, `4.4mm`, `16px`; no unit is points) rounded to eight decimals. `fallback` (16) for none or
 * for what is not a size (an `em` is not one: it is a multiple of the font size).
 */
export function fontSizePt( value: unknown, fallback = DEFAULT_FONT_SIZE ): number {
	if ( typeof value === 'number' ) {
		return value > 0 ? value : fallback;
	}
	const m = typeof value === 'string' ? FONT_SIZE.exec( value ) : null;
	const n = m ? Number( m[ 1 ] ) : 0;
	return m && n > 0 ? Math.round( n * ( UNITS[ ( m[ 2 ] || 'pt' ).toLowerCase() ] || 1 ) * 1e8 ) / 1e8 : fallback;
}

/** The line height as a multiplier of the font size: 1.5 for none (or what is not a length). */
export function lineHeightFactor( value: TextLength | undefined, size: number, fallback = DEFAULT_LINE_HEIGHT ): number {
	if ( typeof value === 'number' ) {
		return value > 0 ? value : fallback;
	}
	const p = parseTextLength( value );
	if ( ! p || p.n <= 0 || size <= 0 ) {
		return fallback;
	}
	if ( p.unit === '%' ) {
		return p.n / 100;
	}
	if ( p.unit === '' || p.unit === 'lh' || p.unit === 'em' ) {
		return p.n;
	}
	return ( p.n * ( UNITS[ p.unit ] || 1 ) ) / size;
}

/** The letter spacing in points: 0 for none (or what is not a length). */
export function letterSpacingPt( value: TextLength | undefined, size: number ): number {
	if ( typeof value === 'number' ) {
		return value;
	}
	const p = parseTextLength( value );
	if ( ! p ) {
		return 0;
	}
	if ( p.unit === '%' || p.unit === '' || p.unit === 'lh' ) {
		return ( p.n / 100 ) * size;
	}
	return p.unit === 'em' ? p.n * size : p.n * ( UNITS[ p.unit ] || 1 );
}


const round8 = ( n: number ) => Math.round( n * 1e8 ) / 1e8;

type TextLike = { type?: string; size?: unknown; lh?: TextLength; runs?: Array< { text?: string; field?: string } >; text?: string; fit?: unknown; h?: number; layout?: { v?: { mode?: string; size?: string } } };

/** A line of a text: the font size times the line height, in points (16 pt and 1.5 when none is said). */
export function textLineBox( size?: unknown, lh?: TextLength ): number {
	const s = fontSizePt( size );
	return round8( s * lineHeightFactor( lh, s ) );
}

/** The lines a text says: one, and one more for each line break in its words (a field is one line, and a text that shrinks to fit is always one). */
function textLines( el: TextLike ): number {
	if ( el.fit ) {
		return 1;
	}
	const words = Array.isArray( el.runs ) ? el.runs.map( ( run ) => run.text ?? '' ).join( '' ) : typeof el.text === 'string' ? el.text : '';
	return 1 + ( words.match( /\n/g ) || [] ).length;
}

/** The height of a text that says none: its lines times its line box. Lines the width wraps are not counted, and nothing is cut off. */
export function textAutoHeight( el: TextLike ): number {
	return round8( textLines( el ) * textLineBox( el.size, el.lh ) );
}

/** Whether a text is as tall as its lines: it has no height, or no size on the vertical axis of its layout (not stretched). */
export function isAutoHeight( el: TextLike ): boolean {
	if ( el.type !== 'text' ) {
		return false;
	}
	const v = el.layout?.v;
	return el.layout && v ? v.mode !== 'stretch' && v.size === undefined : el.h === undefined;
}

/** The vertical position of the content of a text with a height: top (the default and none), center or bottom. */
export function verticalAlignOf( el: { verticalAlign?: unknown } ): 'top' | 'center' | 'bottom' {
	return el.verticalAlign === 'center' || el.verticalAlign === 'bottom' ? el.verticalAlign : 'top';
}

/** How far down the content of a text moves in a box `h` tall: the room the lines leave times 0 (top), 0.5 (center) or 1 (bottom); it never goes up. */
export function textVerticalOffset( el: TextLike & { verticalAlign?: unknown }, h: number ): number {
	const factor = { top: 0, center: 0.5, bottom: 1 }[ verticalAlignOf( el ) ];
	return factor === 0 ? 0 : round8( Math.max( 0, h - textAutoHeight( el ) ) * factor );
}

/** The alignment of a text: its own, else the host's default (what the host says a text with none takes), else left. */
export function textAlignOf( el: { align?: unknown }, fallback: unknown = 'left' ): 'left' | 'center' | 'right' {
	const ok = ( a: unknown ): a is 'left' | 'center' | 'right' => a === 'left' || a === 'center' || a === 'right';
	return ok( el.align ) ? el.align : ok( fallback ) ? fallback : 'left';
}
