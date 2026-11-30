<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Svg;
use PHPUnit\Framework\TestCase;

/**
 * A color's alpha and an opacity are one number: the same fixtures as the JavaScript package.
 */
final class PaintTest extends TestCase {

	public function test_an_alpha_and_an_opacity_are_an_opaque_color_and_their_product() {
		$cases = json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/paint.json' ), true )['cases'];
		foreach ( $cases as $case ) {
			$got = Svg::paint( $case['color'], $case['opacity'] );
			$this->assertSame( $case['paint']['color'], $got['color'], $case['color'] . ' at ' . $case['opacity'] );
			$this->assertEqualsWithDelta( $case['paint']['opacity'], $got['opacity'], 0.00001, $case['color'] . ' at ' . $case['opacity'] );
		}
	}
}
