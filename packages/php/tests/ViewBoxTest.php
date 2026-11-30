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

	/**
	 * An svg that says a size and no viewBox is drawn with the size as its viewBox (a unit of it is a point), and a viewBox that is not said is not written; with neither it is 100 by 100.
	 */
	public function test_an_svg_with_no_viewbox_is_drawn_at_its_size() {
		$sized = array( 'id' => 's', 'type' => 'svg', 'x' => 0, 'y' => 0, 'w' => 48, 'h' => 30, 'paths' => array( array( 'd' => 'M0 0L10 10Z' ) ) );
		$this->assertArrayNotHasKey( 'viewBox', Names::to_attrs( $sized ) );
		$this->assertStringContainsString( 'viewBox="0 0 48 30"', \Camaleaun\Draw\Svg::element( $sized, array() ) );
		$none = array( 'id' => 's', 'type' => 'svg', 'x' => 0, 'y' => 0, 'paths' => array( array( 'd' => 'M0 0L10 10Z' ) ) );
		$this->assertStringContainsString( 'viewBox="0 0 100 100"', \Camaleaun\Draw\Svg::element( $none, array() ) );
	}
}
