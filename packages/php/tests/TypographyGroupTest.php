<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Names;
use Camaleaun\Draw\Svg;
use PHPUnit\Framework\TestCase;

/**
 * The typography of a group, inherited by what is in it: the same fixtures as the JavaScript package.
 */
final class TypographyGroupTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/typography-group.json' ), true );
	}

	public function test_a_group_says_its_typography_and_the_alignment_of_its_text() {
		foreach ( $this->cases()['markup'] as $case ) {
			$attrs = Names::to_attrs( $case['element'] );
			unset( $attrs['type'] );
			$this->assertEquals( $case['attrs'], $attrs, $case['name'] );
		}
	}

	public function test_the_typography_of_a_group_is_read_back_as_the_model() {
		foreach ( $this->cases()['markup'] as $case ) {
			$back = Names::from_attrs( $case['attrs'], null, false, 'group' );
			foreach ( array( 'font', 'size', 'weight', 'color', 'lh', 'ls', 'upper', 'textAlign', 'arrange', 'justify', 'align' ) as $key ) {
				$this->assertEquals( $case['element'][ $key ] ?? null, $back[ $key ] ?? null, $case['name'] . ': ' . $key );
			}
		}
	}

	public function test_what_is_in_a_group_inherits_its_typography() {
		foreach ( $this->cases()['inherit'] as $case ) {
			$group             = $case['group'];
			$group['children'] = $case['children'];
			$this->assertEquals( $case['resolved'], Svg::place_children( $group ), $case['name'] );
		}
	}
}
