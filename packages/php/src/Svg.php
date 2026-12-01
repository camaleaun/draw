<?php
/**
 * A drawing as one SVG: the elements of a frame (rectangles, ellipses, lines, paths, SVG groups, images and text) drawn at their place,
 * in points, with every value escaped. For a page that shows a drawing as it is; a renderer for paper (PDF) has its own needs.
 *
 * @package Camaleaun\Draw
 */

namespace Camaleaun\Draw;

final class Svg {

	/**
	 * A color with its opacity as an opaque color and one alpha (the same as paint() in JavaScript): the alpha of the color (#rrggbbaa, #rgba, rgba() or rgb(r g b / a)) times the opacity, from 0 to 1 and rounded to 4 decimals.
	 * `none`, `transparent` and an opacity of 0 are `none`; any other color (a name, currentColor) is kept as it is.
	 *
	 * @param string       $color   Color.
	 * @param float|string $opacity Opacity.
	 * @return array{color: string, opacity: float}
	 */
	public static function paint( $color, $opacity ) {
		$op   = min( 1.0, max( 0.0, is_numeric( $opacity ) ? (float) $opacity : 1.0 ) );
		$text = trim( (string) $color );
		if ( 0.0 === $op || '' === $text || 1 === preg_match( '/^(none|transparent)$/i', $text ) ) {
			return array(
				'color'   => 'none',
				'opacity' => 1.0,
			);
		}
		$rgb   = $text;
		$alpha = 1.0;
		if ( 1 === preg_match( '/^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i', $text, $hex ) ) {
			$digits = $hex[1];
			if ( strlen( $digits ) <= 4 ) {
				$digits = (string) preg_replace( '/./', '$0$0', $digits );
			}
			$rgb   = '#' . substr( $digits, 0, 6 );
			$alpha = 8 === strlen( $digits ) ? hexdec( substr( $digits, 6 ) ) / 255 : 1.0;
		} elseif ( 1 === preg_match( '/^rgba?\(\s*([^)]*)\)$/i', $text, $fn ) ) {
			$parts = preg_split( '~\s*[,/]\s*|\s+~', $fn[1], -1, PREG_SPLIT_NO_EMPTY );
			$parts = false === $parts ? array() : $parts;
			if ( count( $parts ) >= 3 && 3 === count( array_filter( array_slice( $parts, 0, 3 ), static function ( $p ) {
				return 1 === preg_match( '/^-?\d*\.?\d+%?$/', $p );
			} ) ) ) {
				$rgb = 'rgb(' . implode( ',', array_slice( $parts, 0, 3 ) ) . ')';
				if ( isset( $parts[3] ) && 1 === preg_match( '/^(\d*\.?\d+)(%)?$/', $parts[3], $given ) ) {
					$alpha = min( 1.0, (float) $given[1] / ( ! empty( $given[2] ) ? 100 : 1 ) );
				}
			}
		}

		return array(
			'color'   => $rgb,
			'opacity' => round( $alpha * $op, 4 ),
		);
	}

	/**
	 * A corner radius in points: a number is points, "25%" is that share of the shorter side (0 to 50%: 50% makes a pill or a circle); anything else is 0.
	 * The same as radiusPt() of the TypeScript package.
	 *
	 * @param mixed $value Radius.
	 * @param float $w     The box's width.
	 * @param float $h     The box's height.
	 * @return float
	 */
	public static function radius( $value, $w, $h ) {
		if ( is_string( $value ) ) {
			if ( 1 === preg_match( '/^\s*(-?\d*\.?\d+)\s*%\s*$/', $value, $m ) ) {
				return max( 0.0, min( (float) $m[1], 50.0 ) ) / 100 * min( $w, $h );
			}
			// A length in rem is 16 points for each (the CSS default); the corner is cut to half the shorter side when it is drawn.
			if ( 1 === preg_match( '/^\s*(-?\d*\.?\d+)\s*rem\s*$/i', $value, $m ) ) {
				return max( 0.0, (float) $m[1] ) * 16.0;
			}

			return 0.0;
		}

		return is_numeric( $value ) ? (float) $value : 0.0;
	}

	/**
	 * The drawing of a frame.
	 *
	 * @param array<int, array<string, mixed>> $elements Elements (each with `type`, as Design reads them).
	 * @param float                            $width    Width of the frame.
	 * @param float                            $height   Height of the frame.
	 * @param array<string, string>            $colors   Variable (without `$`) => color, for fills like `$primary`.
	 * @param callable|null                    $image    Gives the address of a picture: `fn( array $element ): string` (default: its `src`).
	 * @return string
	 */
	public static function render( array $elements, $width, $height, array $colors = array(), $image = null ) {
		$width  = max( 1.0, (float) $width );
		$height = max( 1.0, (float) $height );
		// The drawing is the published content: what is hidden there is out (and takes no room in a flow).
		$elements = Visibility::in_context( $elements, 'view' );
		$out    = sprintf( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %s %s" width="%s" height="%s" role="img">', self::n( $width ), self::n( $height ), self::n( $width ), self::n( $height ) );
		foreach ( $elements as $element ) {
			if ( is_array( $element ) && ! Visibility::hidden_in( $element, 'view' ) ) {
				$out .= self::element( $element, $colors, $image );
			}
		}

		return $out . '</svg>';
	}

	/**
	 * A number as text, with no more than 3 decimals.
	 *
	 * @param mixed $value Number.
	 * @return string
	 */
	private static function n( $value ) {
		return rtrim( rtrim( number_format( (float) $value, 3, '.', '' ), '0' ), '.' );
	}

	/**
	 * Escapes an attribute.
	 *
	 * @param string $value Text.
	 * @return string
	 */
	private static function e( $value ) {
		return htmlspecialchars( (string) $value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8' );
	}

	/**
	 * A color for an attribute: a variable looked up in $colors, or a hex/rgb/hsl color as it is; `none` when it is anything else.
	 *
	 * @param mixed                 $value  Value.
	 * @param array<string, string> $colors Variables.
	 * @param string                $other  What to give for nothing.
	 * @return string
	 */
	private static function color( $value, array $colors, $other = 'none' ) {
		$value = is_string( $value ) ? trim( $value ) : '';
		if ( '' === $value ) {
			return $other;
		}
		if ( '$' === $value[0] ) {
			$found = $colors[ substr( $value, 1 ) ] ?? '';

			return '' === $found ? $other : self::color( $found, array(), $other );
		}
		if ( preg_match( '/^(#[0-9a-f]{3,8}|none|transparent|(rgb|hsl)a?\([0-9.,%\s\/deg-]+\))$/i', $value ) ) {
			return $value;
		}

		return $other;
	}

	/**
	 * One element, drawn: the drawing of a single shape block (a frame draws its shapes by drawing each).
	 *
	 * @param array<string, mixed>  $el     Element.
	 * @param array<string, string> $colors Variables.
	 * @param callable|null         $image  Address of a picture.
	 * @return string
	 */
	public static function element( array $el, array $colors = array(), $image = null ) {
		$type   = (string) ( $el['type'] ?? '' );
		$x      = (float) ( $el['x'] ?? 0 );
		$y      = (float) ( $el['y'] ?? 0 );
		$w      = (float) ( $el['w'] ?? 0 );
		$h      = (float) ( $el['h'] ?? 0 );
		$stroke = self::color( $el['stroke'] ?? '', $colors );
		$sw     = (float) ( $el['strokeWidth'] ?? 0 );
		$attrs  = ' fill="' . self::e( self::color( $el['fill'] ?? '', $colors ) ) . '"';
		if ( 'none' !== $stroke && $sw > 0 ) {
			$attrs .= ' stroke="' . self::e( $stroke ) . '" stroke-width="' . self::n( $sw ) . '"';
		}
		$group = '';
		if ( isset( $el['opacity'] ) && (float) $el['opacity'] < 1 ) {
			$group .= ' opacity="' . self::n( max( 0, (float) $el['opacity'] ) ) . '"';
		}
		if ( ! empty( $el['rotation'] ) ) {
			$group .= sprintf( ' transform="rotate(%s %s %s)"', self::n( $el['rotation'] ), self::n( $x + $w / 2 ), self::n( $y + $h / 2 ) );
		}
		switch ( $type ) {
			case 'rect':
			case 'group':
				$r      = is_array( $el['radius'] ?? null ) ? self::radius( $el['radius'][0] ?? 0, (float) $w, (float) $h ) : 0.0;
				$inside = sprintf( '<rect x="%s" y="%s" width="%s" height="%s"%s%s/>', self::n( $x ), self::n( $y ), self::n( $w ), self::n( $h ), $r > 0 ? ' rx="' . self::n( $r ) . '"' : '', $attrs );
				if ( 'group' === $type ) {
					// What is in a group is placed from its corner (a nested SVG moves the origin there) and shown even where it goes out of its box, unless the group clips (`clip`).
					$inner = '';
					if ( isset( $el['inner'] ) && is_string( $el['inner'] ) ) {
						$inner = $el['inner'];
					} else {
						foreach ( self::place_children( $el ) as $child ) {
							$inner .= Visibility::hidden_in( $child, 'view' ) ? '' : self::element( $child, $colors, $image );
						}
					}
					$inside .= sprintf( '<svg x="%s" y="%s" width="%s" height="%s" overflow="%s">%s</svg>', self::n( $x ), self::n( $y ), self::n( $w ), self::n( $h ), ! empty( $el['clip'] ) ? 'hidden' : 'visible', $inner );
				}
				break;
			case 'ellipse':
				$inside = sprintf( '<ellipse cx="%s" cy="%s" rx="%s" ry="%s"%s/>', self::n( $x + $w / 2 ), self::n( $y + $h / 2 ), self::n( $w / 2 ), self::n( $h / 2 ), $attrs );
				break;
			case 'line':
				$inside = sprintf( '<line x1="%s" y1="%s" x2="%s" y2="%s" stroke="%s" stroke-width="%s"/>', self::n( $el['x1'] ?? 0 ), self::n( $el['y1'] ?? 0 ), self::n( $el['x2'] ?? 0 ), self::n( $el['y2'] ?? 0 ), self::e( 'none' === $stroke ? 'currentColor' : $stroke ), self::n( $sw > 0 ? $sw : 1 ) );
				break;
			case 'path':
				$d = (string) ( $el['d'] ?? '' );
				if ( ! Paths::is_data( $d ) ) {
					return '';
				}
				$vw     = max( 1.0, (float) ( $el['vw'] ?? 100 ) );
				$vh     = max( 1.0, (float) ( $el['vh'] ?? 100 ) );
				$inside = sprintf( '<svg x="%s" y="%s" width="%s" height="%s" viewBox="0 0 %s %s" overflow="hidden"><path d="%s"%s/></svg>', self::n( $x ), self::n( $y ), self::n( $w ), self::n( $h ), self::n( $vw ), self::n( $vh ), self::e( $d ), $attrs );
				break;
			case 'svg':
				// No viewBox: the size is the viewBox (a unit of it is a point); with neither, 100 by 100.
				$vw    = max( 1.0, (float) ( $el['vw'] ?? $el['w'] ?? 100 ) );
				$vh    = max( 1.0, (float) ( $el['vh'] ?? $el['h'] ?? 100 ) );
				$paths = '';
				foreach ( (array) ( $el['paths'] ?? array() ) as $path ) {
					if ( is_array( $path ) && Paths::is_data( $path['d'] ?? '' ) ) {
						$paths .= sprintf( '<path d="%s" fill="%s"%s/>', self::e( $path['d'] ), self::e( self::color( $path['fill'] ?? '', $colors, self::color( $el['color'] ?? '', $colors, 'currentColor' ) ) ), 'evenodd' === ( $path['rule'] ?? '' ) ? ' fill-rule="evenodd"' : '' );
					}
				}
				$inside = sprintf( '<svg x="%s" y="%s" width="%s" height="%s" viewBox="%s %s %s %s" overflow="hidden">%s</svg>', self::n( $x ), self::n( $y ), self::n( $w ), self::n( $h ), self::n( (float) ( $el['vx'] ?? 0 ) ), self::n( (float) ( $el['vy'] ?? 0 ) ), self::n( $vw ), self::n( $vh ), $paths );
				break;
			case 'image':
				$src = is_callable( $image ) ? (string) call_user_func( $image, $el ) : (string) ( $el['src'] ?? '' );
				if ( '' === $src || ! preg_match( '#^https?://#i', $src ) ) {
					return '';
				}
				$inside = sprintf( '<image x="%s" y="%s" width="%s" height="%s" href="%s" preserveAspectRatio="%s"/>', self::n( $x ), self::n( $y ), self::n( $w ), self::n( $h ), self::e( $src ), 'cover' === ( $el['fit'] ?? '' ) ? 'xMidYMid slice' : 'xMidYMid meet' );
				break;
			case 'text':
				$text = '';
				foreach ( (array) ( $el['runs'] ?? array() ) as $run ) {
					$text .= is_array( $run ) && isset( $run['text'] ) ? (string) $run['text'] : '';
				}
				if ( '' === $text && isset( $el['text'] ) && is_string( $el['text'] ) ) {
					$text = $el['text'];
				}
				$size   = max( 1.0, (float) ( $el['size'] ?? Text::DEFAULT_FONT_SIZE ) );
				$align  = (string) ( $el['align'] ?? 'left' );
				$anchor = 'center' === $align ? 'middle' : ( 'right' === $align ? 'end' : 'start' );
				$tx     = 'center' === $align ? $x + $w / 2 : ( 'right' === $align ? $x + $w : $x );
				$inside = sprintf( '<text x="%s" y="%s" font-size="%s" text-anchor="%s" fill="%s"%s>%s</text>', self::n( $tx ), self::n( $y + $size + ( isset( $el['h'] ) ? Text::vertical_offset( $el, (float) $h ) : 0.0 ) ), self::n( $size ), $anchor, self::e( self::color( $el['color'] ?? '', $colors, 'currentColor' ) ), isset( $el['weight'] ) ? ' font-weight="' . (int) $el['weight'] . '"' : '', self::e( $text ) );
				break;
			default:
				return '';
		}

		return '' === $group ? $inside : '<g' . $group . '>' . $inside . '</g>';
	}

	/**
	 * What is in a group with the typography it inherits: a text takes what it does not say from its group (its `align` from the group's `textAlign`), and a group in it too, to pass it on
	 * (its own `textAlign`); what an element says stays, and the other blocks have none. The same as inheritText() in JavaScript.
	 *
	 * @param array<string, mixed>             $group    Group (font, weight, size, color, lh, ls, upper, textAlign).
	 * @param array<int, array<string, mixed>> $children What is in it.
	 * @return array<int, array<string, mixed>>
	 */
	public static function inherit_text( array $group, array $children ) {
		$given = array();
		foreach ( array( 'font', 'weight', 'size', 'color', 'lh', 'ls', 'upper' ) as $key ) {
			if ( array_key_exists( $key, $group ) && null !== $group[ $key ] ) {
				$given[ $key ] = $group[ $key ];
			}
		}
		$align = $group['textAlign'] ?? null;
		if ( ! $given && null === $align ) {
			return $children;
		}
		foreach ( $children as $i => $child ) {
			$type = $child['type'] ?? '';
			// A drawing (an svg, a signature) takes only the color (the one its paths that say currentColor are), when it has none of its own: none, empty or currentColor. An explicit none (#00000000) is its own.
			if ( 'svg' === $type || 'signature' === $type ) {
				$own   = $child['color'] ?? null;
				$unset = null === $own || '' === $own || ( is_string( $own ) && 0 === strcasecmp( $own, 'currentColor' ) );
				if ( isset( $given['color'] ) && $unset ) {
					$children[ $i ]['color'] = $given['color'];
				}
				continue;
			}
			if ( 'text' !== $type && 'group' !== $type ) {
				continue;
			}
			foreach ( $given as $key => $value ) {
				if ( ! array_key_exists( $key, $child ) || null === $child[ $key ] ) {
					$children[ $i ][ $key ] = $value;
				}
			}
			$align_key = 'text' === $type ? 'align' : 'textAlign';
			if ( null !== $align && ( ! array_key_exists( $align_key, $child ) || null === $child[ $align_key ] ) ) {
				$children[ $i ][ $align_key ] = $align;
			}
		}

		return $children;
	}

	/**
	 * What is in a group, with its places: in a row or a stack the flow places them (what is hidden takes no room); in a free group each is where it says.
	 *
	 * @param array<string, mixed> $group Group.
	 * @return array<int, array<string, mixed>>
	 */
	public static function place_children( array $group ) {
		$children = self::inherit_text( $group, array_values( array_filter( (array) ( $group['children'] ?? array() ), 'is_array' ) ) );
		if ( ! in_array( $group['arrange'] ?? '', array( 'row', 'stack', 'grid' ), true ) ) {
			return $children;
		}
		$shown = array_keys( array_filter( $children, static function ( $c ) {
			// What is hidden in both places takes no room; what is hidden in one only is placed (the host says the place first: Visibility::in_context).
			return true !== ( $c['hidden'] ?? null );
		} ) );
		$boxes = Flow::boxes( $group, array_map( static function ( $i ) use ( $children ) {
			$child = $children[ $i ];
			// A text that says no height is as tall as its lines.
			if ( 'text' === ( $child['type'] ?? '' ) && empty( $child['h'] ) ) {
				$child['h'] = Text::auto_height( $child );
			}

			return $child;
		}, $shown ) );
		foreach ( $shown as $at => $i ) {
			$children[ $i ] = array_merge( $children[ $i ], $boxes[ $at ] );
		}

		return $children;
	}

	/**
	 * A nested SVG at the place of an element, around what is already drawn inside it (the paths of an SVG group).
	 *
	 * @param array<string, mixed> $el    Element (x, y, w, h, vw, vh).
	 * @param string               $inner SVG already drawn.
	 * @return string
	 */
	public static function nested( array $el, $inner ) {
		return sprintf(
			'<svg x="%s" y="%s" width="%s" height="%s" viewBox="%s %s %s %s" overflow="hidden">%s</svg>',
			self::n( $el['x'] ?? 0 ),
			self::n( $el['y'] ?? 0 ),
			self::n( $el['w'] ?? 0 ),
			self::n( $el['h'] ?? 0 ),
			self::n( (float) ( $el['vx'] ?? 0 ) ),
			self::n( (float) ( $el['vy'] ?? 0 ) ),
			self::n( max( 1.0, (float) ( $el['vw'] ?? 100 ) ) ),
			self::n( max( 1.0, (float) ( $el['vh'] ?? 100 ) ) ),
			$inner
		);
	}

	/**
	 * One path of an SVG group, drawn.
	 *
	 * @param array<string, mixed>  $path   Path (d, fill, rule).
	 * @param array<string, string> $colors Variables.
	 * @param string                $other  Fill when the path has none.
	 * @return string
	 */
	public static function path( array $path, array $colors = array(), $other = 'currentColor' ) {
		$d = (string) ( $path['d'] ?? '' );
		if ( ! Paths::is_data( $d ) ) {
			return '';
		}

		return sprintf( '<path d="%s" fill="%s"%s/>', self::e( $d ), self::e( self::color( $path['fill'] ?? '', $colors, $other ) ), 'evenodd' === ( $path['rule'] ?? '' ) ? ' fill-rule="evenodd"' : '' );
	}

	/**
	 * The frame: the SVG around what its shapes drew.
	 *
	 * @param float  $width  Width.
	 * @param float  $height Height.
	 * @param string $inner  The shapes, drawn.
	 * @return string
	 */
	public static function frame( $width, $height, $inner ) {
		$width  = max( 1.0, (float) $width );
		$height = max( 1.0, (float) $height );

		return sprintf( '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %s %s" width="%s" height="%s" role="img">%s</svg>', self::n( $width ), self::n( $height ), self::n( $width ), self::n( $height ), $inner );
	}
}
