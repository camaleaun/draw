<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Clean;
use Camaleaun\Draw\Names;
use Camaleaun\Draw\Visibility;
use PHPUnit\Framework\TestCase;

/**
 * A block hidden in the editor, in the published content or in both: the same fixtures as the JavaScript package.
 */
final class VisibilityTest extends TestCase {

	/** The attributes of the block, without its type (the block's name says it). */
	private function written( array $model ) {
		$attrs = Names::to_attrs( array( 'type' => 'rect' ) + $model );
		unset( $attrs['type'] );
		return $attrs;
	}

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/visibility.json' ), true );
	}

	/** Every element, groups before what is in them. */
	private function flat( array $list ) {
		$out = array();
		foreach ( $list as $el ) {
			$out[] = $el;
			if ( ! empty( $el['children'] ) ) {
				$out = array_merge( $out, $this->flat( $el['children'] ) );
			}
		}
		return $out;
	}

	public function test_a_block_hidden_in_a_place_is_read() {
		foreach ( $this->cases()['read'] as $case ) {
			$this->assertSame( $case['model'], Names::from_attrs( $case['attrs'], null, false, 'rect' ), wp_json( $case['attrs'] ) );
		}
	}

	public function test_hidden_is_written_as_the_core_says_it_or_by_place() {
		foreach ( $this->cases()['write'] as $case ) {
			$this->assertSame( $case['attrs'], $this->written( $case['model'] ), wp_json( $case['model'] ) );
		}
	}

	public function test_a_visibility_written_and_read_comes_back_the_same() {
		foreach ( array( true, array( 'edit' => true ), array( 'view' => true ) ) as $hidden ) {
			$this->assertSame( array( 'hidden' => $hidden ), Names::from_attrs( $this->written( array( 'hidden' => $hidden ) ), null, false, 'rect' ) );
		}
	}

	public function test_the_cleaning_keeps_where_it_is_hidden() {
		foreach ( $this->cases()['clean'] as $case ) {
			$out = ( new Clean( array() ) )->element( array( 'id' => 'r1', 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10, 'fill' => '#000000' ) + $case['element'] );
			$this->assertIsArray( $out, wp_json( $case['element'] ) );
			if ( null === $case['hidden'] ) {
				$this->assertArrayNotHasKey( 'hidden', $out, wp_json( $case['element'] ) );
			} else {
				$this->assertSame( $case['hidden'], $out['hidden'], wp_json( $case['element'] ) );
			}
		}
	}

	public function test_in_context_says_which_are_hidden_in_a_place() {
		foreach ( $this->cases()['context'] as $case ) {
			$before = wp_json( $case['elements'] );
			foreach ( array( 'edit', 'view' ) as $place ) {
				$out    = $this->flat( Visibility::in_context( $case['elements'], $place ) );
				$hidden = array();
				foreach ( $out as $el ) {
					$this->assertTrue( ! array_key_exists( 'hidden', $el ) || true === $el['hidden'], 'only booleans' );
					if ( true === ( $el['hidden'] ?? null ) ) {
						$hidden[] = $el['id'];
					}
				}
				$this->assertSame( $case[ $place ], $hidden, $place );
			}
			$this->assertSame( $before, wp_json( $case['elements'] ), 'the original is not changed' );
		}
		$this->assertTrue( Visibility::hidden_in( array( 'hidden' => array( 'view' => true ) ), 'view' ) );
		$this->assertFalse( Visibility::hidden_in( array( 'hidden' => array( 'view' => true ) ), 'edit' ) );
		$this->assertTrue( Visibility::hidden_in( array( 'hidden' => true ), 'edit' ) );
		$this->assertFalse( Visibility::hidden_in( array(), 'view' ) );
	}
}
