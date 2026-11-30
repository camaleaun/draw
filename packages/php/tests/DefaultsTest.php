<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Names;
use PHPUnit\Framework\TestCase;

/**
 * What is the default is not written (decision 0010): the same fixtures as the JavaScript package.
 */
final class DefaultsTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/defaults.json' ), true );
	}

	public function test_a_text_does_not_write_its_defaults() {
		$cases = $this->cases();
		foreach ( $cases['write'] as $case ) {
			$attrs = Names::to_attrs( $case['element'], array(), null, $cases['fonts'], $cases['defaultFont'] );
			$this->assertEquals( $case['typography'], $attrs['style']['typography'] ?? null, wp_json( $case['element'] ) );
			$this->assertSame( $case['fontFamily'], $attrs['fontFamily'] ?? null, wp_json( $case['element'] ) );
		}
	}

	public function test_an_absent_key_stays_absent() {
		$back = Names::from_attrs(
			array(
				'inline' => array( 'start' => '0px', 'width' => '100px' ),
				'block'  => array( 'start' => '0px' ),
			),
			null,
			true,
			'text',
			$this->cases()['fonts']
		);
		foreach ( array( 'size', 'lh', 'lineHeight', 'weight', 'font' ) as $key ) {
			$this->assertArrayNotHasKey( $key, $back, $key );
		}
	}
}
