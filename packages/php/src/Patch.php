<?php
/**
 * Operations on a design by the id of an element, for an agent that changes a part of a template without sending it whole: `set` (merge
 * attributes; null takes one away), `insert` (an element at an index of the page or of a group), `remove` and `move`. All or nothing: when an
 * operation cannot be done, nothing is changed and the error says which operation (by its place in the list) and why. The same as
 * applyPatch() in packages/js/src/patch.ts (the fixtures in packages/fixtures/patch.json).
 *
 * @package Camaleaun\Draw
 */

namespace Camaleaun\Draw;

/**
 * Patch.
 */
final class Patch {

	/**
	 * The most operations in one patch.
	 */
	const MAX_OPS = 200;

	/**
	 * Applies the operations to a design (the design given is not changed).
	 *
	 * @param array<string, mixed>             $design A design with `elements` (a group holds `children`).
	 * @param array<int, array<string, mixed>> $ops    Operations.
	 * @return array{ok: true, design: array<string, mixed>}|array{ok: false, error: array{op: int, code: string}}
	 */
	public static function apply( array $design, array $ops ) {
		$design['elements'] = array_values( (array) ( $design['elements'] ?? array() ) );
		if ( count( $ops ) > self::MAX_OPS ) {
			return self::fail( 0, 'too_many' );
		}
		foreach ( array_values( $ops ) as $i => $op ) {
			$code = is_array( $op ) ? self::one( $design['elements'], $op ) : 'bad_op';
			if ( null !== $code ) {
				return self::fail( $i, $code );
			}
		}

		return array(
			'ok'     => true,
			'design' => $design,
		);
	}

	/**
	 * An error.
	 *
	 * @param int    $op   Place of the operation.
	 * @param string $code Why.
	 * @return array{ok: false, error: array{op: int, code: string}}
	 */
	private static function fail( $op, $code ) {
		return array(
			'ok'    => false,
			'error' => array(
				'op'   => $op,
				'code' => $code,
			),
		);
	}

	/**
	 * Where an element is: the list that holds it and its index, as a path of indexes (`children` between them); null when it is not there.
	 *
	 * @param array<int, array<string, mixed>> $elements Elements.
	 * @param string                           $id       Id.
	 * @return array<int, int>|null
	 */
	private static function path( array $elements, $id ) {
		foreach ( $elements as $i => $element ) {
			if ( ( $element['id'] ?? null ) === $id ) {
				return array( $i );
			}
			$inside = self::path( (array) ( $element['children'] ?? array() ), $id );
			if ( null !== $inside ) {
				return array_merge( array( $i ), $inside );
			}
		}

		return null;
	}

	/**
	 * The list (by reference) at the end of a path of indexes, without its last one.
	 *
	 * @param array<int, array<string, mixed>> $elements Elements.
	 * @param array<int, int>                  $path     Path.
	 * @return array<int, array<string, mixed>>
	 */
	private static function &list_of( array &$elements, array $path ) {
		$list = &$elements;
		foreach ( array_slice( $path, 0, -1 ) as $i ) {
			$list = &$list[ $i ]['children'];
		}

		return $list;
	}

	/**
	 * Whether an id is anywhere in a list of elements (and in what they hold).
	 *
	 * @param array<int, array<string, mixed>> $elements Elements.
	 * @param string                           $id       Id.
	 * @return bool
	 */
	private static function has( array $elements, $id ) {
		return null !== self::path( $elements, $id );
	}

	/**
	 * Every id in an element and what it holds.
	 *
	 * @param array<string, mixed> $element Element.
	 * @return string[]
	 */
	private static function ids( array $element ) {
		$out = array( (string) ( $element['id'] ?? '' ) );
		foreach ( (array) ( $element['children'] ?? array() ) as $child ) {
			$out = array_merge( $out, self::ids( (array) $child ) );
		}

		return $out;
	}

	/**
	 * Puts an element in the list of the page or of a group, at an index (the end when none).
	 *
	 * @param array<int, array<string, mixed>> $elements Page elements.
	 * @param string|null                      $parent   Id of a group; null for the page.
	 * @param array<string, mixed>             $element  The element.
	 * @param int|null                         $index    Index.
	 * @return string|null An error code.
	 */
	private static function put( array &$elements, $parent, array $element, $index ) {
		if ( null === $parent ) {
			$list = &$elements;
		} else {
			$at = self::path( $elements, $parent );
			if ( null === $at ) {
				return 'unknown_id';
			}
			$list = &self::list_of( $elements, $at );
			$list = &$list[ end( $at ) ];
			if ( 'group' !== ( $list['type'] ?? '' ) ) {
				return 'not_a_group';
			}
			$list['children'] = array_values( (array) ( $list['children'] ?? array() ) );
			$list             = &$list['children'];
		}
		$index = null === $index ? count( $list ) : max( 0, min( (int) $index, count( $list ) ) );
		array_splice( $list, $index, 0, array( $element ) );

		return null;
	}

	/**
	 * One operation.
	 *
	 * @param array<int, array<string, mixed>> $elements Page elements.
	 * @param array<string, mixed>             $op       Operation.
	 * @return string|null An error code.
	 */
	private static function one( array &$elements, array $op ) {
		$kind  = (string) ( $op['op'] ?? '' );
		$id    = (string) ( $op['id'] ?? '' );
		$index = isset( $op['index'] ) && is_numeric( $op['index'] ) ? (int) $op['index'] : null;
		if ( 'insert' === $kind ) {
			$element = is_array( $op['element'] ?? null ) ? $op['element'] : null;
			if ( ! $element || '' === (string) ( $element['id'] ?? '' ) || '' === (string) ( $element['type'] ?? '' ) ) {
				return 'bad_op';
			}
			foreach ( self::ids( $element ) as $new ) {
				if ( self::has( $elements, $new ) ) {
					return 'duplicate_id';
				}
			}

			return self::put( $elements, isset( $op['parent'] ) ? (string) $op['parent'] : null, $element, $index );
		}
		if ( ! in_array( $kind, array( 'set', 'remove', 'move' ), true ) || '' === $id ) {
			return 'bad_op';
		}
		$at = self::path( $elements, $id );
		if ( null === $at ) {
			return 'unknown_id';
		}
		if ( 'set' === $kind ) {
			$attrs = is_array( $op['attrs'] ?? null ) ? $op['attrs'] : null;
			if ( null === $attrs || array_key_exists( 'id', $attrs ) || array_key_exists( 'type', $attrs ) || array_key_exists( 'children', $attrs ) ) {
				return 'bad_op';
			}
			$list = &self::list_of( $elements, $at );
			foreach ( $attrs as $key => $value ) {
				if ( null === $value ) {
					unset( $list[ end( $at ) ][ $key ] );
				} else {
					$list[ end( $at ) ][ $key ] = $value;
				}
			}

			return null;
		}
		$list    = &self::list_of( $elements, $at );
		$element = $list[ end( $at ) ];
		if ( 'remove' === $kind ) {
			array_splice( $list, end( $at ), 1 );

			return null;
		}
		// Move: not into itself or into what it holds.
		$parent = array_key_exists( 'parent', $op ) && null !== $op['parent'] ? (string) $op['parent'] : null;
		if ( null !== $parent && in_array( $parent, self::ids( $element ), true ) ) {
			return 'cycle';
		}
		$copy = $elements;
		$from = &self::list_of( $copy, $at );
		array_splice( $from, end( $at ), 1 );
		$code = self::put( $copy, $parent, $element, $index );
		if ( null === $code ) {
			$elements = $copy;
		}

		return $code;
	}
}
