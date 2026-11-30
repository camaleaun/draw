<?php
/**
 * Where a block is hidden. The model keeps `hidden: true` (in the editor and in the published content) or `hidden: { edit: true }` / `{ view: true }` (in one of
 * them); a block says it in `metadata.blockVisibility` (`false` for both, `{ editor: false }` or `{ published: false }` for one: docs/decisions/0011). The drawing code
 * reads a boolean, so a host says the place first: `in_context( $elements, 'edit' | 'view' )` gives the elements with `hidden` as a boolean for that place.
 *
 * The same as `visibility.ts` of the JavaScript package.
 *
 * @package Camaleaun\Draw
 */

namespace Camaleaun\Draw;

/**
 * Where a block is hidden.
 */
class Visibility {

	/**
	 * Whether an element is hidden in a place: hidden in both (`true`), or in that place.
	 *
	 * @param array<string, mixed> $element Element.
	 * @param string               $place   `edit` or `view`.
	 * @return bool
	 */
	public static function hidden_in( array $element, $place ) {
		$hidden = $element['hidden'] ?? null;
		if ( true === $hidden ) {
			return true;
		}

		return is_array( $hidden ) && true === ( $hidden[ $place ] ?? null );
	}

	/**
	 * The elements as they are in a place: `hidden` is `true` for what is hidden there and is not there for the rest; a group's children too.
	 *
	 * @param array<int, array<string, mixed>> $elements Elements.
	 * @param string                           $place    `edit` or `view`.
	 * @return array<int, array<string, mixed>>
	 */
	public static function in_context( array $elements, $place ) {
		$out = array();
		foreach ( $elements as $element ) {
			if ( ! is_array( $element ) ) {
				$out[] = $element;
				continue;
			}
			$hidden = self::hidden_in( $element, $place );
			unset( $element['hidden'] );
			if ( $hidden ) {
				$element['hidden'] = true;
			}
			if ( isset( $element['children'] ) && is_array( $element['children'] ) ) {
				$element['children'] = self::in_context( $element['children'], $place );
			}
			$out[] = $element;
		}

		return $out;
	}
}
