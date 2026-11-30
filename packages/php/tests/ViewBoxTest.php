<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Names;
use PHPUnit\Framework\TestCase;

/**
 * The viewBox of an svg has its origin (vx, vy): the same fixtures as the JavaScript package.
 */
final class ViewBoxTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/viewbox.json' ), true );
	}

	public function test_the_viewbox_is_written_with_its_origin() {
		foreach ( $this->cases()['write'] as $case ) {
			$attrs = Names::to_attrs( $case['element'] );
			$this->assertSame( $case['viewBox'], $attrs['viewBox'], wp_json( $case['element'] ) );
			$this->assertArrayNotHasKey( 'vx', $attrs );
		}
	}

	public function test_the_viewbox_is_read_with_its_origin() {
		foreach ( $this->cases()['read'] as $case ) {
			$out = Names::from_attrs( array( 'viewBox' => $case['viewBox'] ), null, false, 'svg' );
			foreach ( array( 'vx', 'vy', 'vw', 'vh' ) as $key ) {
				$this->assertEquals( $case['model'][ $key ] ?? null, $out[ $key ] ?? null, $case['viewBox'] . ' ' . $key );
			}
		}
	}
}
