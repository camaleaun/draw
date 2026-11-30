<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Names;
use Camaleaun\Draw\Text;
use PHPUnit\Framework\TestCase;

/**
 * The vertical position of a text with a height: the same fixtures as the JavaScript package.
 */
final class TextVerticalTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/text-vertical.json' ), true );
	}

	public function test_the_vertical_position_is_an_attribute_of_its_own() {
		foreach ( $this->cases()['markup'] as $case ) {
			$attrs = Names::to_attrs( $case['element'] );
			$this->assertArrayNotHasKey( 'verticalAlign', $attrs, 'it is not an attribute of its own' );
			$this->assertSame( $case['verticalAlign'] ?? null, $attrs['style']['typography']['align']['vertical'] ?? null );
			$this->assertSame( $case['textAlign'] ?? null, $attrs['style']['typography']['align']['text'] ?? null );
			$back = Names::from_attrs( $attrs, null, false, 'text' );
			$this->assertSame( $case['verticalAlign'] ?? null, $back['verticalAlign'] ?? null );
		}
	}

	public function test_the_offset_of_the_content() {
		foreach ( $this->cases()['offset'] as $case ) {
			$this->assertEquals( $case['offset'], Text::vertical_offset( $case['element'], $case['h'] ), wp_json( $case['element'] ) . ' in ' . $case['h'] );
		}
		$this->assertSame( 'top', Text::vertical_align( array( 'verticalAlign' => 'middle' ) ) );
		$this->assertSame( 'bottom', Text::vertical_align( array( 'verticalAlign' => 'bottom' ) ) );
		$this->assertSame( 'top', Text::vertical_align( array() ) );
	}
}
