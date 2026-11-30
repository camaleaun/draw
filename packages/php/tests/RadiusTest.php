<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Names;
use Camaleaun\Draw\Svg;
use PHPUnit\Framework\TestCase;

/**
 * A corner radius: a number, a percentage of the shorter side or a length in rem (16 px each). The same fixtures as the JavaScript package.
 */
final class RadiusTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/radius.json' ), true );
	}

	public function test_a_radius_is_a_number_a_percentage_or_a_length_in_rem() {
		foreach ( $this->cases()['points'] as $case ) {
			$this->assertEqualsWithDelta( (float) $case['pt'], Svg::radius( $case['value'], (float) $case['w'], (float) $case['h'] ), 0.00001, wp_json( $case['value'] ) );
		}
	}

	public function test_a_radius_in_rem_is_read_and_written_back_as_the_file_says_it() {
		foreach ( $this->cases()['markup'] as $case ) {
			$model = Names::from_attrs( $case['attrs'], null, false, 'rect' );
			$this->assertSame( $case['radius'], $model['radius'], $case['name'] );
			$attrs = Names::to_attrs( array( 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 128, 'h' => 164, 'radius' => $case['radius'] ) );
			$this->assertSame( $case['attrs']['style'], $attrs['style'], $case['name'] );
		}
	}
}
