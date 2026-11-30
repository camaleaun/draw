<?php
/**
 * The line height and the letter spacing of a text, which may have a unit: the same as `typography.ts` of the TypeScript package.
 *
 * A number is the line height a multiplier of the font size (1.5), the letter spacing points. A text is a length with its unit: `em` (the font size: 1.4em is 1.4, 0.05em is 5%), `lh` (a
 * multiplier, the line height's own), `%` (of the font size), px, pt, mm, cm, in; with no unit a letter spacing is a percentage and a line height a multiplier.
 *
 * @package Camaleaun\Draw
 */

namespace Camaleaun\Draw;

/**
 * Typography lengths.
 */
final class Text {

	/** What a text has when it says none (decision 0010): 16 pt and 1.5 times its size, and the weight 400; the file does not write them. */
	const DEFAULT_FONT_SIZE   = 16.0;
	const DEFAULT_LINE_HEIGHT = 1.5;
	const DEFAULT_FONT_WEIGHT = 400;

	const PARSE = '/^\s*(-?\d*\.?\d+)\s*(lh|em|%|px|pt|mm|cm|in)?\s*$/i';

	const FONT_SIZE = '/^\s*(\d*\.?\d+)\s*(px|pt|mm|cm|in)?\s*$/i';

	/**
	 * A text length as a number and its unit ('' when it has none).
	 *
	 * @param mixed $value Value.
	 * @return array{0: float, 1: string}|null Null when it is not a length.
	 */
	public static function parse( $value ) {
		if ( ! is_string( $value ) || 1 !== preg_match( self::PARSE, $value, $m ) ) {
			return null;
		}

		return array( (float) $m[1], strtolower( $m[2] ?? '' ) );
	}

	/**
	 * A font size in points: a number is points, a text is a length with its unit (`12.5pt`, `4.4mm`, `16px`; no unit is points) rounded to eight decimals; the fallback for none or
	 * for what is not a size (an `em` is not one).
	 *
	 * @param mixed $value    Value.
	 * @param float $fallback What none is.
	 * @return float
	 */
	public static function font_size( $value, $fallback = self::DEFAULT_FONT_SIZE ) {
		if ( is_int( $value ) || is_float( $value ) ) {
			return $value > 0 ? (float) $value : (float) $fallback;
		}
		if ( ! is_string( $value ) || 1 !== preg_match( self::FONT_SIZE, $value, $m ) || (float) $m[1] <= 0 ) {
			return (float) $fallback;
		}

		return round( (float) $m[1] * ( Page::UNITS[ strtolower( $m[2] ?? 'pt' ) ] ?? 1 ), 8 );
	}

	/**
	 * The line height as a multiplier of the font size.
	 *
	 * @param mixed $value    Value (a number, or a length with a unit).
	 * @param float $size     Font size.
	 * @param float $fallback What none is.
	 * @return float
	 */
	public static function line_height( $value, $size, $fallback = self::DEFAULT_LINE_HEIGHT ) {
		if ( is_int( $value ) || is_float( $value ) ) {
			return $value > 0 ? (float) $value : (float) $fallback;
		}
		$p = self::parse( $value );
		if ( null === $p || $p[0] <= 0 || $size <= 0 ) {
			return (float) $fallback;
		}
		if ( '%' === $p[1] ) {
			return $p[0] / 100;
		}
		if ( '' === $p[1] || 'lh' === $p[1] || 'em' === $p[1] ) {
			return $p[0];
		}

		return $p[0] * ( Page::UNITS[ $p[1] ] ?? 1 ) / $size;
	}

	/**
	 * The letter spacing in points.
	 *
	 * @param mixed $value Value (a number: points; or a length with a unit).
	 * @param float $size  Font size.
	 * @return float
	 */
	public static function letter_spacing( $value, $size ) {
		if ( is_int( $value ) || is_float( $value ) ) {
			return (float) $value;
		}
		$p = self::parse( $value );
		if ( null === $p ) {
			return 0.0;
		}
		if ( in_array( $p[1], array( '%', '', 'lh' ), true ) ) {
			return $p[0] / 100 * $size;
		}

		if ( 'em' === $p[1] ) {
			return $p[0] * $size;
		}

		return $p[0] * ( Page::UNITS[ $p[1] ] ?? 1 );
	}

	/**
	 * A line of a text: the font size times the line height, in points (16 pt and 1.5 when none is said).
	 *
	 * @param mixed $size Size (a number of points, or a length with its unit).
	 * @param mixed $lh   Line height.
	 * @return float
	 */
	public static function line_box( $size = null, $lh = null ) {
		$points = self::font_size( $size );

		return round( $points * self::line_height( $lh, $points ), 8 );
	}

	/**
	 * The lines a text says: one, and one more for each line break in its words (a field is one line, and a text that shrinks to fit is always one).
	 *
	 * @param array<string, mixed> $el Text element.
	 * @return int
	 */
	private static function lines( array $el ) {
		if ( ! empty( $el['fit'] ) ) {
			return 1;
		}
		$words = '';
		if ( isset( $el['runs'] ) && is_array( $el['runs'] ) ) {
			foreach ( $el['runs'] as $run ) {
				$words .= is_array( $run ) && isset( $run['text'] ) && is_string( $run['text'] ) ? $run['text'] : '';
			}
		} elseif ( isset( $el['text'] ) && is_string( $el['text'] ) ) {
			$words = $el['text'];
		}

		return 1 + substr_count( $words, "\n" );
	}

	/**
	 * The height of a text that says none: its lines times its line box. Lines the width wraps are not counted, and nothing is cut off.
	 *
	 * @param array<string, mixed> $el Text element.
	 * @return float
	 */
	public static function auto_height( array $el ) {
		return round( self::lines( $el ) * self::line_box( $el['size'] ?? null, $el['lh'] ?? null ), 8 );
	}

	/**
	 * Whether a text is as tall as its lines: it has no height, or no size on the vertical axis of its layout (not stretched).
	 *
	 * @param array<string, mixed> $el Element.
	 * @return bool
	 */
	public static function is_auto_height( array $el ) {
		if ( 'text' !== ( $el['type'] ?? '' ) ) {
			return false;
		}
		if ( isset( $el['layout']['v'] ) && is_array( $el['layout']['v'] ) ) {
			$v = $el['layout']['v'];

			return 'stretch' !== ( $v['mode'] ?? 'start' ) && ! isset( $v['size'] );
		}

		return ! isset( $el['h'] );
	}

	/**
	 * The vertical position of the content of a text with a height: top (the default and none), center or bottom.
	 *
	 * @param array<string, mixed> $el Element.
	 * @return string
	 */
	public static function vertical_align( array $el ) {
		$value = $el['verticalAlign'] ?? '';

		return in_array( $value, array( 'center', 'bottom' ), true ) ? $value : 'top';
	}

	/**
	 * How far down the content of a text moves in a box `$h` tall: the room the lines leave times 0 (top), 0.5 (center) or 1 (bottom); it never goes up.
	 *
	 * @param array<string, mixed> $el Element.
	 * @param float                $h  Height of the box.
	 * @return float
	 */
	public static function vertical_offset( array $el, $h ) {
		$factor = array(
			'top'    => 0,
			'center' => 0.5,
			'bottom' => 1,
		)[ self::vertical_align( $el ) ];

		return 0 === $factor ? 0.0 : round( max( 0.0, $h - self::auto_height( $el ) ) * $factor, 8 );
	}

	/**
	 * The alignment of a text: its own, else the host's default (what the host says a text with none takes), else left.
	 *
	 * @param array<string, mixed> $el      Element.
	 * @param string               $default The host's default alignment.
	 * @return string
	 */
	public static function align( array $el, $default = 'left' ) {
		$ok = array( 'left', 'center', 'right' );
		if ( isset( $el['align'] ) && in_array( $el['align'], $ok, true ) ) {
			return $el['align'];
		}

		return in_array( $default, $ok, true ) ? $default : 'left';
	}
}
