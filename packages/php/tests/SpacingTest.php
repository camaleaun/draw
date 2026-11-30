<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Flow;
use Camaleaun\Draw\Names;
use PHPUnit\Framework\TestCase;

/**
 * The padding of a group has four sides, as the core writes it: the same fixtures as the JavaScript package.
 */
final class SpacingTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/spacing.json' ), true );
	}

	public function test_the_padding_is_one_length_or_an_object_with_the_sides_that_are_not_0() {
		foreach ( $this->cases()['markup'] as $case ) {
			$attrs = Names::to_attrs( $case['element'] );
			unset( $attrs['type'] );
			$this->assertEquals( $case['attrs'], $attrs, $case['name'] );
		}
	}

	public function test_the_padding_is_read_back_as_the_model() {
		foreach ( $this->cases()['markup'] as $case ) {
			$back = Names::from_attrs( $case['attrs'], null, false, 'group' );
			$want = $case['model'] ?? $case['element'];
			$this->assertEquals( $want['padding'], $back['padding'], $case['name'] );
		}
	}

	public function test_a_flow_places_what_is_in_it_inside_a_padding_of_four_sides() {
		foreach ( $this->cases()['flow'] as $case ) {
			$boxes = Flow::boxes( $case['group'], $case['items'] );
			$this->assertEquals( $case['boxes'], $boxes, $case['name'] );
		}
	}
}
