<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Names;
use PHPUnit\Framework\TestCase;

/**
 * The position, the size and the anchor of a block are `inline` and `block` (decision 0010): the same fixtures as the JavaScript package.
 */
final class AxesTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/axes.json' ), true );
	}

	public function test_the_axes_are_written_without_what_is_the_default() {
		foreach ( $this->cases()['pairs'] as $case ) {
			$this->assertEquals( $case['attrs'], Names::to_attrs( $case['element'] ), $case['name'] );
		}
	}

	public function test_the_axes_are_read_back_as_a_layout_or_as_a_box() {
		foreach ( $this->cases()['pairs'] as $case ) {
			$back = Names::from_attrs( $case['attrs'], null, false, $case['element']['type'] );
			$want = $case['element'];
			if ( isset( $want['layout'] ) ) {
				$this->assertSame( $want['layout']['ref'] ?? 'page', $back['layout']['ref'], $case['name'] );
				foreach ( array( 'h', 'v' ) as $axis ) {
					$this->assertSame( $want['layout'][ $axis ]['mode'], $back['layout'][ $axis ]['mode'], $case['name'] . ' ' . $axis );
					$this->assertSame( $want['layout'][ $axis ]['size'] ?? null, $back['layout'][ $axis ]['size'] ?? null, $case['name'] . ' ' . $axis . ' size' );
				}
			} else {
				$this->assertArrayNotHasKey( 'layout', $back, $case['name'] );
				$this->assertEquals( array( $want['x'], $want['y'], $want['w'], $want['h'] ), array( $back['x'], $back['y'], $back['w'], $back['h'] ), $case['name'] );
			}
		}
	}
}
