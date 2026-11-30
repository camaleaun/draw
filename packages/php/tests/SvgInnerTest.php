<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Design;
use PHPUnit\Framework\TestCase;

/**
 * The paths of an svg are inner blocks with only d, fill and rule: the same fixtures as the JavaScript package.
 */
final class SvgInnerTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/svg-inner.json' ), true );
	}

	public function test_the_paths_of_an_svg_are_inner_blocks_with_only_d_fill_and_rule() {
		foreach ( $this->cases()['write'] as $case ) {
			$markup = Design::elements_to_markup( array( $case['element'] ) );
			foreach ( $case['children'] as $child ) {
				$this->assertStringContainsString( $child, $markup );
			}
			$this->assertStringNotContainsStringIgnoringCase( 'stroke', $markup );
		}
	}

	public function test_a_path_block_with_an_attribute_that_is_not_d_fill_or_rule_is_read_without_it() {
		foreach ( $this->cases()['read'] as $case ) {
			$elements = Design::elements_from_markup( $case['markup'] );
			$this->assertSame( $case['paths'], $elements[0]['paths'] );
		}
	}
}
