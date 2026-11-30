<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Clean;
use Camaleaun\Draw\Names;
use PHPUnit\Framework\TestCase;

/**
 * The lock of a block, as the core says it (lock { move, remove }): the same fixtures as the JavaScript package.
 */
final class LockTest extends TestCase {

	/** The attributes of the block, without its type (the block's name says it). */
	private function written( array $model ) {
		$attrs = Names::to_attrs( array( 'type' => 'rect' ) + $model );
		unset( $attrs['type'] );
		return $attrs;
	}

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/lock.json' ), true );
	}

	public function test_the_lock_of_a_block_is_read_as_locked() {
		foreach ( $this->cases()['read'] as $case ) {
			$this->assertSame( $case['model'], Names::from_attrs( $case['attrs'], null, false, 'rect' ), wp_json( $case['attrs'] ) );
		}
	}

	public function test_locked_is_written_as_the_core_says_it() {
		foreach ( $this->cases()['write'] as $case ) {
			$this->assertSame( $case['attrs'], $this->written( $case['model'] ), wp_json( $case['model'] ) );
		}
	}

	public function test_a_lock_written_and_read_comes_back_the_same() {
		foreach ( array( array( 'move' => true, 'remove' => true ), array( 'move' => true ), array( 'remove' => true ) ) as $locked ) {
			$this->assertSame( array( 'locked' => $locked ), Names::from_attrs( $this->written( array( 'locked' => $locked ) ), null, false, 'rect' ) );
		}
	}

	public function test_the_cleaning_keeps_only_move_and_remove() {
		foreach ( $this->cases()['clean'] as $case ) {
			$out = ( new Clean( array() ) )->element( array( 'id' => 'r1', 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10, 'fill' => '#000000' ) + $case['element'] );
			$this->assertIsArray( $out, wp_json( $case['element'] ) );
			if ( null === $case['locked'] ) {
				$this->assertArrayNotHasKey( 'locked', $out, wp_json( $case['element'] ) );
			} else {
				$this->assertSame( $case['locked'], $out['locked'], wp_json( $case['element'] ) );
			}
		}
	}
}
