<?php
/**
 * The attributes of an element as a core block says them: `style.typography` (fontSize, lineHeight, letterSpacing, fontWeight, align { text, vertical }, textTransform), `style.color` (text, background),
 * `style.border`, `style.spacing`, `fontFamily`, `lock: { move, remove }`, `metadata`, `anchor`, and every length with its unit (`"13px"`, `"0px"`). This reads them as the names the file used
 * before (`Names` takes it from there), so both forms are read with the same code; a key of the new form wins over the old one.
 *
 * The same as `core.ts` of the TypeScript package.
 *
 * @package Camaleaun\Draw
 */

namespace Camaleaun\Draw;

/**
 * Core block attributes, read.
 */
final class Core {

	/** The names a block gives a position and the two ends of a line (the model keeps x, y, x1, y1, x2, y2). */
	const LINE_NAMES = array(
		'x'  => 'inlineStart',
		'y'  => 'blockStart',
		'x1' => 'inline1',
		'y1' => 'block1',
		'x2' => 'inline2',
		'y2' => 'block2',
	);

	const LENGTH = '/^\s*(-?\d*\.?\d+)\s*(px|pt|mm|cm|in)?\s*$/i';

	/**
	 * A number the way JSON says it: an integer when it is one.
	 *
	 * @param float|int $n Number.
	 * @return float|int
	 */
	private static function num( $n ) {
		return is_float( $n ) && floor( $n ) === $n && abs( $n ) < 1e12 ? (int) $n : $n;
	}

	/**
	 * Whether a value is a map (a JSON object), not a list.
	 *
	 * @param mixed $value Value.
	 * @return bool
	 */
	private static function is_map( $value ) {
		return is_array( $value ) && ( array() === $value || array_keys( $value ) !== range( 0, count( $value ) - 1 ) );
	}

	/**
	 * The kebab case core gives a name (`CertSans` is `cert-sans`): the slug of a font family.
	 *
	 * @param string $name Name.
	 * @return string
	 */
	public static function slug( $name ) {
		$name = preg_replace( '/([a-z0-9])([A-Z])/', '$1-$2', (string) $name );

		return trim( (string) preg_replace( '/[^a-z0-9]+/', '-', strtolower( (string) $name ) ), '-' );
	}

	/**
	 * A length in points: a number is points; a text is a length with its unit (px, pt, mm, cm, in; none is points). What is not a plain length is kept.
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	public static function length_pt( $value ) {
		if ( ! is_string( $value ) || 1 !== preg_match( self::LENGTH, $value, $m ) ) {
			return $value;
		}

		return self::num( round( (float) $m[1] * ( Page::UNITS[ strtolower( $m[2] ?? 'pt' ) ] ?? 1 ), 8 ) );
	}

	/**
	 * A font size or a minimum: points as a number ("13pt", "13px", "13"), any other unit as the length it is ("4.4mm").
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	private static function size_from( $value ) {
		if ( is_string( $value ) && 1 === preg_match( self::LENGTH, $value, $m ) && in_array( strtolower( $m[2] ?? 'pt' ), array( 'pt', 'px' ), true ) ) {
			return self::num( (float) $m[1] );
		}

		return $value;
	}

	/**
	 * A number written as text ("1.4", "400") as the number.
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	private static function numeric( $value ) {
		return is_string( $value ) && 1 === preg_match( '/^\s*-?\d*\.?\d+\s*$/', $value ) ? self::num( (float) $value ) : $value;
	}

	/**
	 * The padding of a group as the model keeps it: a number when the four sides are the same, an array with the sides that are said otherwise.
	 *
	 * @param mixed $value One length, or an array with top, right, bottom and left.
	 * @return mixed
	 */
	private static function padding_from( $value ) {
		if ( ! self::is_map( $value ) ) {
			return self::length_pt( $value );
		}
		$sides = array();
		foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
			if ( isset( $value[ $side ] ) ) {
				$sides[ $side ] = self::length_pt( $value[ $side ] );
			}
		}
		if ( 4 === count( $sides ) && 1 === count( array_unique( $sides, SORT_REGULAR ) ) ) {
			return reset( $sides );
		}

		return $sides;
	}

	/**
	 * The padding as the file says it: one length when the four sides are the same, the sides that are not 0 otherwise.
	 *
	 * @param mixed $value Number, or array with top, right, bottom and left.
	 * @return mixed
	 */
	private static function padding_to( $value ) {
		if ( ! is_array( $value ) ) {
			return self::pt( $value );
		}
		$sides = array();
		foreach ( array( 'top', 'right', 'bottom', 'left' ) as $side ) {
			$sides[ $side ] = isset( $value[ $side ] ) && is_numeric( $value[ $side ] ) ? $value[ $side ] + 0 : 0;
		}
		if ( 1 === count( array_unique( $sides, SORT_REGULAR ) ) ) {
			return self::pt( reset( $sides ) );
		}
		$out = array();
		foreach ( $sides as $side => $n ) {
			if ( 0 !== $n && 0.0 !== (float) $n ) {
				$out[ $side ] = self::pt( $n );
			}
		}

		return $out;
	}

	/**
	 * The radius of a border: one length for all corners, or an object by corner, as the list of four the model keeps.
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	private static function radius_from( $value ) {
		if ( self::is_map( $value ) ) {
			$out = array();
			foreach ( array( 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ) as $corner ) {
				$out[] = self::length_pt( $value[ $corner ] ?? 0 );
			}

			return $out;
		}
		if ( is_string( $value ) || is_int( $value ) || is_float( $value ) ) {
			$one = self::length_pt( $value );

			return array( $one, $one, $one, $one );
		}

		return $value;
	}

	/**
	 * A core layout object as what the model keeps: arrange, justify, align, columns.
	 *
	 * @param array<string, mixed> $layout Layout.
	 * @return array<string, mixed>
	 */
	private static function arrange_from( array $layout ) {
		$horizontal = array(
			'left'          => 'start',
			'center'        => 'center',
			'right'         => 'end',
			'space-between' => 'between',
		);
		$vertical   = array(
			'top'           => 'start',
			'center'        => 'center',
			'bottom'        => 'end',
			'space-between' => 'between',
		);
		$out        = array();
		$is_grid        = 'grid' === ( $layout['type'] ?? '' );
		$is_vertical    = 'vertical' === ( $layout['orientation'] ?? '' );
		$out['arrange'] = $is_grid ? 'grid' : ( $is_vertical ? 'stack' : 'row' );
		if ( $is_grid && isset( $layout['columnCount'] ) ) {
			$out['columns'] = $layout['columnCount'];
		}
		$across         = isset( $layout['justifyContent'] ) ? ( $horizontal[ (string) $layout['justifyContent'] ] ?? $layout['justifyContent'] ) : null;
		$along          = isset( $layout['verticalAlignment'] ) ? ( $vertical[ (string) $layout['verticalAlignment'] ] ?? $layout['verticalAlignment'] ) : null;
		// The main axis of a row is horizontal and of a stack vertical: `justify` is the main one, `align` the other.
		$justify = $is_vertical && ! $is_grid ? $along : $across;
		$align   = $is_vertical && ! $is_grid ? $across : $along;
		if ( null !== $justify ) {
			$out['justify'] = $justify;
		}
		if ( null !== $align ) {
			$out['align'] = $align;
		}

		return $out;
	}

	/**
	 * The typography and color of a part of the verification (`code`, `hint`), as the model keeps them.
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	private static function part_from( $value ) {
		if ( ! self::is_map( $value ) || ( ! self::is_map( $value['typography'] ?? null ) && ! self::is_map( $value['color'] ?? null ) ) ) {
			return $value;
		}
		$typography = self::is_map( $value['typography'] ?? null ) ? $value['typography'] : array();
		$out        = array();
		if ( isset( $typography['fontSize'] ) ) {
			$out['size'] = self::size_from( $typography['fontSize'] );
		}
		if ( isset( $typography['fontWeight'] ) ) {
			$out['weight'] = self::numeric( $typography['fontWeight'] );
		}
		if ( self::is_map( $value['color'] ?? null ) && isset( $value['color']['text'] ) ) {
			$out['color'] = $value['color']['text'];
		}
		if ( isset( $typography['lineHeight'] ) ) {
			$out['lineHeight'] = self::numeric( $typography['lineHeight'] );
		}

		return $out;
	}

	/**
	 * The family the file says for a font: the slug of a font the host has gives its name; any other value is the name as written.
	 *
	 * @param mixed                   $value Value.
	 * @param array<int, string>|null $fonts The families the host has.
	 * @return mixed
	 */
	private static function family_from( $value, $fonts ) {
		if ( ! is_string( $value ) || ! is_array( $fonts ) ) {
			return $value;
		}
		foreach ( $fonts as $name ) {
			if ( self::slug( $name ) === $value ) {
				return $name;
			}
		}

		return $value;
	}

	/**
	 * The attributes of a block read as the names the file used before; what is not in the new form passes through.
	 *
	 * @param array<string, mixed>    $attrs Attributes.
	 * @param string                  $type  The type of the element ('' when it is not known).
	 * @param array<int, string>|null $fonts The families the host has.
	 * @return array<string, mixed>
	 */
	public static function from_core( array $block_attrs, $type = '', $fonts = null ) {
		$attrs = self::axes_from( $block_attrs );
		// The position is written `inlineStart` and `blockStart` (the logical names, which follow the writing direction); a plain `x` or `y` is no position.
		$out = array();
		foreach ( $attrs as $key => $value ) {
			if ( 'x' === $key || 'y' === $key ) {
				continue;
			}
			$out[ array_search( $key, self::LINE_NAMES, true ) ?: $key ] = $value;
		}
		$style      = self::is_map( $out['style'] ?? null ) ? $out['style'] : array();
		unset( $out['style'] );
		$typography = self::is_map( $style['typography'] ?? null ) ? $style['typography'] : array();
		$color      = self::is_map( $style['color'] ?? null ) ? $style['color'] : array();
		$border     = self::is_map( $style['border'] ?? null ) ? $style['border'] : array();
		$spacing    = self::is_map( $style['spacing'] ?? null ) ? $style['spacing'] : array();
		$dimensions = self::is_map( $style['dimensions'] ?? null ) ? $style['dimensions'] : array();
		$set        = static function ( $key, $value ) use ( &$out ) {
			if ( null !== $value ) {
				$out[ $key ] = $value;
			}
		};

		// An image's `id` is its attachment (a number); the id of the element is its `anchor`.
		if ( 'image' === $type && ( is_int( $out['id'] ?? null ) || is_float( $out['id'] ?? null ) ) ) {
			$out['attachment'] = $out['id'];
			unset( $out['id'] );
		}

		// What every element has.
		if ( self::is_map( $out['lock'] ?? null ) ) {
			// The lock is `lock { move, remove }`; the model keeps `locked { move?, remove? }`, with only what is true (nothing when neither).
			$lock = $out['lock'];
			unset( $out['lock'] );
			$locked = array_filter(
				array(
					'move'   => ! empty( $lock['move'] ) ? true : null,
					'remove' => ! empty( $lock['remove'] ) ? true : null,
				)
			);
			if ( $locked ) {
				$out['locked'] = $locked;
			}
		}
		if ( isset( $dimensions['aspectRatio'] ) ) {
			$set( 'lock', self::numeric( $dimensions['aspectRatio'] ) );
		}
		if ( self::is_map( $out['metadata'] ?? null ) ) {
			$metadata = $out['metadata'];
			unset( $out['metadata'] );
			$set( 'name', $metadata['name'] ?? null );
			// false: hidden in both; { editor: false } and / or { published: false }: hidden in that place (both: hidden in both).
			$visibility = $metadata['blockVisibility'] ?? null;
			if ( false === $visibility ) {
				$out['hidden'] = true;
			} elseif ( self::is_map( $visibility ) ) {
				$edit = false === ( $visibility['editor'] ?? null );
				$view = false === ( $visibility['published'] ?? null );
				if ( $edit && $view ) {
					$out['hidden'] = true;
				} elseif ( $edit || $view ) {
					$out['hidden'] = $edit ? array( 'edit' => true ) : array( 'view' => true );
				}
			}
		}
		if ( isset( $out['anchor'] ) ) {
			// In the place the anchor had, so the element reads back with its keys in the order it was written.
			$renamed = array();
			foreach ( $out as $key => $value ) {
				$renamed['anchor' === $key ? 'id' : $key] = $value;
			}
			$out = $renamed;
		}
		foreach ( array( 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'qr' ) as $key ) {
			if ( isset( $out[ $key ] ) ) {
				$out[ $key ] = self::length_pt( $out[ $key ] );
			}
		}
		if ( self::is_map( $out['layout'] ?? null ) && isset( $out['layout']['reference'] ) ) {
			$layout = array();
			foreach ( $out['layout'] as $key => $value ) {
				$layout['reference' === $key ? 'ref' : $key] = $value;
			}
			$out['layout'] = $layout;
		}

		// A text.
		if ( isset( $out['textVariants'] ) && is_array( $out['textVariants'] ) ) {
			$variants = array();
			foreach ( $out['textVariants'] as $group ) {
				if ( self::is_map( $group ) ) {
					$variants = array_merge( $variants, $group );
				}
			}
			unset( $out['textVariants'] );
			$out['variants'] = $variants;
		}
		if ( isset( $out['fontFamily'] ) ) {
			$out['font'] = self::family_from( $out['fontFamily'], $fonts );
			unset( $out['fontFamily'] );
		}
		$set( 'weight', isset( $typography['fontWeight'] ) ? self::numeric( $typography['fontWeight'] ) : null );
		$set( 'size', isset( $typography['fontSize'] ) ? self::size_from( $typography['fontSize'] ) : null );
		$set( 'lineHeight', isset( $typography['lineHeight'] ) ? self::numeric( $typography['lineHeight'] ) : null );
		$set( 'letterSpacing', isset( $typography['letterSpacing'] ) ? self::size_from( $typography['letterSpacing'] ) : null );
		// The text's alignment: `style.typography.align { text, vertical }` (docs/decisions/0012).
		$alignment = self::is_map( $typography['align'] ?? null ) ? $typography['align'] : array();
		if ( 'group' === $type ) {
			// A group's `align` is the flow's: the alignment of the text its texts inherit is `textAlign`.
			$set( 'textAlign', $alignment['text'] ?? null );
		} else {
			$set( 'align', $alignment['text'] ?? null );
			$set( 'verticalAlign', $alignment['vertical'] ?? null );
		}
		if ( 'uppercase' === ( $typography['textTransform'] ?? null ) ) {
			$out['upper'] = true;
		}
		$set( 'color', $color['text'] ?? null );
		if ( isset( $out['fitText'] ) ) {
			$out['fit'] = $out['fitText'];
			unset( $out['fitText'] );
		}
		if ( isset( $out['minFontSize'] ) ) {
			$out['min'] = self::size_from( $out['minFontSize'] );
			unset( $out['minFontSize'] );
		}

		// A shape, a line.
		$set( 'fill', $color['background'] ?? null );
		$set( 'stroke', $border['color'] ?? null );
		if ( isset( $border['width'] ) ) {
			$out['strokeWidth'] = self::length_pt( $border['width'] );
		}
		$set( 'dash', $border['style'] ?? null );
		if ( isset( $border['radius'] ) ) {
			$out['radius'] = self::radius_from( $border['radius'] );
		}

		// A group and the verification.
		if ( self::is_map( $out['arrange'] ?? null ) ) {
			$layout = $out['arrange'];
			unset( $out['arrange'] );
			$out = array_merge( $out, self::arrange_from( $layout ) );
		}
		if ( 'verification' === $type && self::is_map( $typography['align'] ?? null ) && isset( $typography['align']['text'] ) ) {
			$out['align'] = $typography['align']['text'];
		}
		if ( isset( $spacing['blockGap'] ) ) {
			$out['gap'] = self::length_pt( $spacing['blockGap'] );
		}
		if ( isset( $spacing['padding'] ) ) {
			$out['padding'] = self::padding_from( $spacing['padding'] );
		}
		foreach ( array( 'code', 'hint' ) as $key ) {
			if ( isset( $out[ $key ] ) ) {
				$out[ $key ] = self::part_from( $out[ $key ] );
			}
		}

		// An image.
		if ( 'image' === $type ) {
			if ( isset( $out['url'] ) ) {
				$out['src'] = $out['url'];
				unset( $out['url'] );
			}
			if ( isset( $out['scale'] ) ) {
				$out['fit'] = $out['scale'];
				unset( $out['scale'] );
			}
			if ( isset( $out['aspectRatio'] ) ) {
				$out['ratio'] = $out['aspectRatio'];
				unset( $out['aspectRatio'] );
			}
		}

		return $out;
	}

	/**
	 * A number as text, the way JSON says it (the shortest that reads back the same), with no `.0`.
	 *
	 * @param float|int $n Number.
	 * @return string
	 */
	private static function num_text( $n ) {
		$text = (string) json_encode( round( (float) $n, 8 ) );

		return '.0' === substr( $text, -2 ) ? substr( $text, 0, -2 ) : $text;
	}

	/**
	 * A line height as a core block says it: a number is the multiplier of the font size ("1.4"), and so is a length in `lh` (`1.4lh`: the unit is left out); any other unit stays.
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	private static function line_height_to( $value ) {
		if ( is_int( $value ) || is_float( $value ) ) {
			return self::num_text( $value );
		}
		if ( is_string( $value ) && 1 === preg_match( '/^\s*(-?\d*\.?\d+)\s*lh\s*$/i', $value, $m ) ) {
			return self::num_text( (float) $m[1] );
		}

		return $value;
	}

	/**
	 * A number of points as a length with its unit ("13px": a pixel is a point); what is not a number is as it is.
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	private static function pt( $value ) {
		return ( is_int( $value ) || is_float( $value ) ) ? self::num_text( $value ) . 'px' : self::round_length( $value );
	}

	/**
	 * A length written as text with its number rounded to eight decimals (`9.280000000000001pt` is `9.28pt`, `2.8e-14pt` is `0pt`); any other text is as it is.
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	private static function round_length( $value ) {
		if ( is_string( $value ) && 1 === preg_match( '/^\s*(-?\d*\.?\d+(?:e[+-]?\d+)?)\s*(px|pt|mm|cm|in|%|em)\s*$/i', $value, $m ) ) {
			// A file writes px (a pixel is a point here): a length written in pt is the same number in px.
			$unit = strtolower( $m[2] );

			return self::num_text( (float) $m[1] ) . ( 'pt' === $unit ? 'px' : $unit );
		}
		if ( is_string( $value ) && 1 === preg_match( '/^\s*calc\(/i', $value ) ) {
			return preg_replace( '/(\d)pt\b/i', '$1px', $value );
		}

		return $value;
	}

	/**
	 * The lengths of the axes of a layout (`start`, `size`), rounded.
	 *
	 * @param array<string, mixed> $layout Layout.
	 * @return array<string, mixed>
	 */
	private static function round_layout( array $layout ) {
		foreach ( $layout as $key => $axis ) {
			if ( is_array( $axis ) ) {
				foreach ( array( 'start', 'size' ) as $name ) {
					if ( isset( $axis[ $name ] ) ) {
						$layout[ $key ][ $name ] = self::round_length( $axis[ $name ] );
					}
				}
			}
		}

		return $layout;
	}

	/**
	 * `arrange`, `justify`, `align` and `columns` of a group as a core layout object.
	 *
	 * @param mixed $arrange row, stack or grid.
	 * @param mixed $justify Main axis alignment.
	 * @param mixed $align   Cross axis alignment.
	 * @param mixed $columns Columns of a grid.
	 * @return array<string, mixed>
	 */
	private static function arrange_to( $arrange, $justify, $align, $columns ) {
		$horizontal = array(
			'start'   => 'left',
			'center'  => 'center',
			'end'     => 'right',
			'between' => 'space-between',
		);
		$vertical   = array(
			'start'   => 'top',
			'center'  => 'center',
			'end'     => 'bottom',
			'between' => 'space-between',
		);
		$out        = array( 'type' => 'grid' === $arrange ? 'grid' : 'flex' );
		$is_stack   = 'stack' === $arrange;
		if ( 'row' === $arrange || $is_stack ) {
			$out['orientation'] = $is_stack ? 'vertical' : 'horizontal';
		}
		if ( 'grid' === $arrange && null !== $columns ) {
			$out['columnCount'] = $columns;
		}
		// The main axis of a row is horizontal and of a stack vertical.
		$across = $is_stack ? $align : $justify;
		$along  = $is_stack ? $justify : $align;
		if ( null !== $across ) {
			$out['justifyContent'] = $horizontal[ (string) $across ] ?? $across;
		}
		if ( null !== $along ) {
			$out['verticalAlignment'] = $vertical[ (string) $along ] ?? $along;
		}

		return $out;
	}

	/**
	 * The typography and color of a part of the verification (`code`, `hint`) as a core block says them.
	 *
	 * @param mixed $value Value.
	 * @return mixed
	 */
	private static function part_to( $value ) {
		if ( ! is_array( $value ) ) {
			return $value;
		}
		$typography = array();
		$out        = array();
		foreach ( $value as $key => $item ) {
			if ( 'size' === $key ) {
				$typography['fontSize'] = self::pt( $item );
			} elseif ( 'weight' === $key ) {
				$typography['fontWeight'] = (string) $item;
			} elseif ( 'lineHeight' === $key ) {
				$typography['lineHeight'] = self::line_height_to( $item );
			} elseif ( 'color' === $key ) {
				$out['color'] = array( 'text' => $item );
			} else {
				$out[ $key ] = $item;
			}
		}

		return ( $typography ? array( 'typography' => $typography ) : array() ) + $out;
	}

	/**
	 * The attributes of an element (with the names a block says in full: `width`, `lineHeight`, `text`…) as the attributes of a core block; what has no core name is as it is.
	 *
	 * @param array<string, mixed>    $attrs Attributes.
	 * @param string                  $type  The type of the element.
	 * @param array<int, string>|null $fonts The families the host has.
	 * @param string|null             $default_font The font that is the host's default: it is not written.
	 * @return array<string, mixed>
	 */
	public static function to_core( array $attrs, $type = '', $fonts = null, $default_font = null ) {
		$out        = array();
		$typography = array();
		$color      = array();
		$border     = array();
		$spacing    = array();
		$dimensions = array();
		$metadata   = array();
		$is_group   = 'group' === $type;
		$lengths    = array( 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'qr', 'minFontSize' );
		foreach ( $attrs as $key => $value ) {
			if ( 'id' === $key ) {
				$out['anchor'] = $value;
			} elseif ( 'attachment' === $key ) {
				$out['id'] = $value;
			} elseif ( 'locked' === $key ) {
				// A boolean is no lock: only `{ move?, remove? }` is written (nothing wrote the boolean before 0.71).
				$lock = is_array( $value ) ? array_filter(
					array(
						'move'   => ! empty( $value['move'] ) ? true : null,
						'remove' => ! empty( $value['remove'] ) ? true : null,
					)
				) : array();
				if ( $lock ) {
					$out['lock'] = $lock;
				}
			} elseif ( 'lock' === $key ) {
				$dimensions['aspectRatio'] = is_int( $value ) || is_float( $value ) ? self::num_text( $value ) : (string) $value;
			} elseif ( 'name' === $key ) {
				$metadata['name'] = $value;
			} elseif ( 'hidden' === $key ) {
				$edit = is_array( $value ) && ! empty( $value['edit'] );
				$view = is_array( $value ) && ! empty( $value['view'] );
				if ( true === $value || ( $edit && $view ) ) {
					$metadata['blockVisibility'] = false;
				} elseif ( $edit || $view ) {
					$metadata['blockVisibility'] = $edit ? array( 'editor' => false ) : array( 'published' => false );
				} elseif ( $value && ! is_array( $value ) ) {
					$metadata['blockVisibility'] = false;
				}
			} elseif ( in_array( $key, $lengths, true ) ) {
				$out[ self::LINE_NAMES[ $key ] ?? $key ] = self::pt( $value );
			} elseif ( 'min' === $key ) {
				$out['minFontSize'] = self::pt( $value );
			} elseif ( 'layout' === $key && is_array( $value ) ) {
				$layout = array();
				foreach ( self::round_layout( $value ) as $k => $v ) {
					$layout['ref' === $k ? 'reference' : $k] = $v;
				}
				$out['layout'] = $layout;
			} elseif ( 'variants' === $key && is_array( $value ) ) {
				$out['textVariants'] = array( $value );
			} elseif ( 'font' === $key ) {
				// The font the host says is its default is not written (decision 0010).
				if ( '' !== $value && ( null === $default_font || $value !== $default_font ) ) {
					$out['fontFamily'] = is_string( $value ) && is_array( $fonts ) && in_array( $value, $fonts, true ) ? self::slug( $value ) : $value;
				}
			} elseif ( 'weight' === $key ) {
				if ( (float) $value !== (float) Text::DEFAULT_FONT_WEIGHT ) {
					$typography['fontWeight'] = (string) $value;
				}
			} elseif ( 'size' === $key ) {
				// A size of 16 pt is the default: not written.
				if ( self::length_pt( $value ) !== Text::DEFAULT_FONT_SIZE && self::length_pt( $value ) !== (int) Text::DEFAULT_FONT_SIZE ) {
					$typography['fontSize'] = self::pt( $value );
				}
			} elseif ( 'lineHeight' === $key ) {
				if ( self::line_height_to( $value ) !== (string) Text::DEFAULT_LINE_HEIGHT ) {
					$typography['lineHeight'] = self::line_height_to( $value );
				}
			} elseif ( 'letterSpacing' === $key ) {
				$typography['letterSpacing'] = self::pt( $value );
			} elseif ( 'align' === $key && ! $is_group ) {
				$typography['align'] = array( 'text' => $value ) + ( isset( $typography['align']['vertical'] ) ? array( 'vertical' => $typography['align']['vertical'] ) : array() );
			} elseif ( 'verticalAlign' === $key && ! $is_group ) {
				// The vertical position of the content of a text with a height; top is the default: not written.
				if ( 'center' === $value || 'bottom' === $value ) {
					$typography['align'] = ( isset( $typography['align']['text'] ) ? array( 'text' => $typography['align']['text'] ) : array() ) + array( 'vertical' => $value );
				}
			} elseif ( 'textAlign' === $key && $is_group ) {
				$typography['align'] = array( 'text' => $value );
			} elseif ( 'upper' === $key ) {
				if ( $value ) {
					$typography['textTransform'] = 'uppercase';
				}
			} elseif ( 'color' === $key ) {
				$color['text'] = $value;
			} elseif ( 'fit' === $key && 'image' !== $type ) {
				$out['fitText'] = $value;
			} elseif ( 'fill' === $key ) {
				$color['background'] = $value;
			} elseif ( 'stroke' === $key ) {
				$border['color'] = $value;
			} elseif ( 'strokeWidth' === $key ) {
				$border['width'] = self::pt( $value );
			} elseif ( 'dash' === $key ) {
				$border['style'] = $value;
			} elseif ( ( 'opacity' === $key && 1.0 === (float) $value ) || ( 'rotation' === $key && 0.0 === (float) $value ) || ( 'radius' === $key && is_array( $value ) && 4 === count( $value ) && 0 === count( array_filter( $value, static function ( $corner ) {
				return 0.0 !== (float) $corner;
			} ) ) ) ) {
				// What is the default (opaque, not turned, square corners) is not written.
				continue;
			} elseif ( 'radius' === $key && is_array( $value ) && 4 === count( $value ) ) {
				$same = true;
				foreach ( $value as $corner ) {
					$same = $same && $corner === $value[0];
				}
				if ( $same ) {
					$border['radius'] = self::pt( $value[0] );
				} else {
					$border['radius'] = array();
					foreach ( array( 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ) as $i => $name ) {
						$border['radius'][ $name ] = self::pt( $value[ $i ] );
					}
				}
			} elseif ( 'arrange' === $key && $is_group ) {
				// A group made free again keeps the key with nothing in it: it says no arrange.
				if ( null !== $value ) {
					$out['arrange'] = self::arrange_to( $value, $attrs['justify'] ?? null, $attrs['align'] ?? null, $attrs['columns'] ?? null );
				}
			} elseif ( in_array( $key, array( 'justify', 'columns', 'align' ), true ) && $is_group ) {
				// What a row, a stack or a grid has (a free group has none: what it kept of its flow is not written).
				continue;
			} elseif ( 'gap' === $key ) {
				$spacing['blockGap'] = self::pt( $value );
			} elseif ( 'padding' === $key ) {
				$spacing['padding'] = self::padding_to( $value );
			} elseif ( 'src' === $key && 'image' === $type ) {
				$out['url'] = $value;
			} elseif ( 'ratio' === $key && 'image' === $type ) {
				$out['aspectRatio'] = $value;
			} elseif ( 'fit' === $key ) {
				$out['scale'] = $value;
			} elseif ( 'code' === $key || 'hint' === $key ) {
				$out[ $key ] = self::part_to( $value );
			} else {
				$out[ $key ] = $value;
			}
		}
		$style = array();
		foreach ( array(
			'typography' => $typography,
			'color'      => $color,
			'border'     => $border,
			'spacing'    => $spacing,
			'dimensions' => $dimensions,
		) as $name => $part ) {
			if ( $part ) {
				$style[ $name ] = $part;
			}
		}
		$out = self::axes_to( $out );
		if ( $metadata ) {
			$out['metadata'] = $metadata;
		}
		if ( $style ) {
			$out['style'] = $style;
		}

		return $out;
	}

	/**
	 * A distance that is nothing: not said, 0, or `0px`.
	 *
	 * @param mixed $value Value.
	 * @return bool
	 */
	private static function is_zero( $value ) {
		return null === $value || 0 === $value || 0.0 === $value || ( is_string( $value ) && 1 === preg_match( '/^\s*0*\.?0*\s*(px|pt|mm|cm|in|%)?\s*$/i', $value ) && 1 === preg_match( '/\d/', $value ) );
	}

	/**
	 * Whether a value is a plain length (a number, or a number with a unit that is not a percentage).
	 *
	 * @param mixed $value Value.
	 * @return bool
	 */
	private static function is_length( $value ) {
		return is_int( $value ) || is_float( $value ) || ( is_string( $value ) && 1 === preg_match( '/^\s*(-?\d*\.?\d+)\s*(px|pt|mm|cm|in)?\s*$/i', $value ) );
	}

	/**
	 * The position, the size and the anchor of a block as the two objects that say them: `inline` (start, width, mode) and `block` (start, height, …), and `reference`
	 * at the top; what is the default (`mode` start, `start` 0px, `reference` page; `start` is always the start edge, the `mode` only a label) is not written. The size of an anchor is the width (the height): it wins over a box's.
	 *
	 * @param array<string, mixed> $out The attributes in the form `to_core` builds.
	 * @return array<string, mixed>
	 */
	private static function axes_to( array $out ) {
		$layout = self::is_map( $out['layout'] ?? null ) ? $out['layout'] : null;
		$result = $out;
		unset( $result['inlineStart'], $result['blockStart'], $result['width'], $result['height'], $result['layout'] );
		$axes = array(
			'inline' => array( $out['inlineStart'] ?? null, $out['width'] ?? null, $layout['horizontal'] ?? null, 'width' ),
			'block'  => array( $out['blockStart'] ?? null, $out['height'] ?? null, $layout['vertical'] ?? null, 'height' ),
		);
		foreach ( $axes as $name => $parts ) {
			list( $start, $size, $from, $size_key ) = $parts;
			$at   = self::is_map( $from ) ? $from : array();
			$axis = array();
			if ( isset( $at['mode'] ) && is_string( $at['mode'] ) && 'start' !== $at['mode'] ) {
				$axis['mode'] = $at['mode'];
			}
			// `start` is always the start edge; `mode` only a label. A box says its start (also 0px); an anchor does not say a start of nothing, and the box that was drawn from it (x, y, w, h)
			// is what it came to, not what the block says, so it is not written.
			$edge = $at ? ( $at['start'] ?? null ) : $start;
			// From the center, the end or the inset the start is said even when it is 0px.
			$from_edge = isset( $at['mode'] ) && is_string( $at['mode'] ) && 'start' !== $at['mode'];
			if ( null !== $edge && ( ! $at || ! self::is_zero( $edge ) || $from_edge ) ) {
				$axis['start'] = $edge;
			}
			$wide = $at ? ( $at['size'] ?? null ) : $size;
			if ( null !== $wide ) {
				$axis[ $size_key ] = $wide;
			}
			if ( $axis ) {
				$result[ $name ] = $axis;
			}
		}
		if ( $layout && isset( $layout['reference'] ) && 'page' !== $layout['reference'] ) {
			$result['reference'] = $layout['reference'];
		}

		return $result;
	}

	/**
	 * The position, the size and the anchor of a block read from the two objects it says them in (`inline`, `block`, `reference`), as the keys `from_core` reads below: `inlineStart`,
	 * `blockStart`, `width`, `height` and a `layout` of `horizontal`, `vertical` and `reference`. A block has a layout when it says an anchor (`mode`, a label), a reference, or a
	 * size that is not a plain length (`100%`); else it is a box (start and size).
	 *
	 * @param array<string, mixed> $attrs Attributes of the block.
	 * @return array<string, mixed>
	 */
	private static function axes_from( array $attrs ) {
		if ( ! self::is_map( $attrs['inline'] ?? null ) && ! self::is_map( $attrs['block'] ?? null ) && ! isset( $attrs['reference'] ) ) {
			return $attrs;
		}
		$out = $attrs;
		unset( $out['inline'], $out['block'], $out['reference'] );
		$axes     = array(
			array( self::is_map( $attrs['inline'] ?? null ) ? $attrs['inline'] : array(), 'inlineStart', 'width', 'horizontal' ),
			array( self::is_map( $attrs['block'] ?? null ) ? $attrs['block'] : array(), 'blockStart', 'height', 'vertical' ),
		);
		// An anchor: the file says a `mode` (a label of how a tool shows the offset), a reference, or a size that is not a plain length (`100%`).
		$anchored = isset( $attrs['reference'] );
		foreach ( $axes as $parts ) {
			list( $axis, , $size ) = $parts;
			$anchored = $anchored || isset( $axis['mode'] ) || ( isset( $axis[ $size ] ) && ! self::is_length( $axis[ $size ] ) );
		}
		$layout = array();
		foreach ( $axes as $parts ) {
			list( $axis, $start, $size, $name ) = $parts;
			// A box says its start; an anchor says it in its layout.
			if ( ! $anchored && isset( $axis['start'] ) ) {
				$out[ $start ] = $axis['start'];
			}
			// A box says its size; an anchor says it in its layout (`size`), and the box it comes to is worked out, not kept.
			if ( ! $anchored && isset( $axis[ $size ] ) && self::is_length( $axis[ $size ] ) ) {
				$out[ $size ] = $axis[ $size ];
			}
			if ( $anchored ) {
				$one = array(
					'mode'  => isset( $axis['mode'] ) && in_array( $axis['mode'], array( 'center', 'end', 'inset' ), true ) ? $axis['mode'] : 'start',
					'start' => $axis['start'] ?? '0px',
				);
				if ( isset( $axis[ $size ] ) ) {
					$one['size'] = $axis[ $size ];
				}
				$layout[ $name ] = $one;
			}
		}
		if ( $anchored ) {
			$layout['reference'] = is_string( $attrs['reference'] ?? null ) ? $attrs['reference'] : 'page';
			$out['layout']       = $layout;
		}

		return $out;
	}
}
