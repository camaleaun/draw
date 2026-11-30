<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Names;
use Camaleaun\Draw\Page;
use PHPUnit\Framework\TestCase;

/**
 * A file writes lengths in px (a pixel is a point here): the same fixtures as the JavaScript package.
 */
final class UnitsTest extends TestCase {

	private function cases() {
		return json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/units.json' ), true );
	}

	public function test_a_file_writes_lengths_in_px() {
		foreach ( $this->cases()['write'] as $case ) {
			$attrs = Names::to_attrs( $case['element'] );
			unset( $attrs['type'] );
			$this->assertSame( $case['attrs'], $attrs, wp_json( $case['element'] ) );
		}
	}

	public function test_the_reader_still_accepts_pt_px_and_a_bare_number() {
		foreach ( $this->cases()['read'] as $case ) {
			$this->assertSame( $case['model'], Names::from_attrs( $case['attrs'], null, false, 'rect' ), wp_json( $case['attrs'] ) );
		}
	}

	public function test_a_page_that_is_round_in_no_unit_is_written_in_px() {
		$this->assertSame( array( '1920px', '1080px' ), Page::size( 1920, 1080 ) );
	}
}
