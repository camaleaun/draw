<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Patch;
use PHPUnit\Framework\TestCase;

/**
 * Operations on a design by the id of an element: the same fixtures as the JavaScript package.
 */
final class PatchTest extends TestCase {

	private $fixture;

	protected function setUp(): void {
		$this->fixture = json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/patch.json' ), true );
	}

	/** @return array<string, array<string, mixed>> */
	public function cases() {
		$out = array();
		foreach ( json_decode( (string) file_get_contents( __DIR__ . '/../../fixtures/patch.json' ), true )['cases'] as $case ) {
			$out[ $case['name'] ] = array( $case );
		}
		return $out;
	}

	private function find( array $elements, $id ) {
		foreach ( $elements as $element ) {
			if ( ( $element['id'] ?? '' ) === $id ) {
				return $element;
			}
			$found = $this->find( (array) ( $element['children'] ?? array() ), $id );
			if ( $found ) {
				return $found;
			}
		}
		return null;
	}

	/**
	 * @dataProvider cases
	 */
	public function test_a_case( $case ) {
		$design = $this->fixture['design'];
		$result = Patch::apply( $design, $case['ops'] );
		if ( isset( $case['error'] ) ) {
			$this->assertFalse( $result['ok'] );
			$this->assertSame( $case['error']['op'], $result['error']['op'] );
			$this->assertSame( $case['error']['code'], $result['error']['code'] );
			$this->assertArrayNotHasKey( 'design', $result, 'Nothing is changed when an operation fails.' );
			return;
		}
		$this->assertTrue( $result['ok'] );
		$after = $result['design'];
		foreach ( (array) ( $case['check'] ?? array() ) as $id => $element ) {
			$this->assertEquals( $element, $this->find( $after['elements'], $id ), $id );
		}
		if ( isset( $case['order'] ) ) {
			$this->assertSame( $case['order'], array_column( $after['elements'], 'id' ) );
		}
		foreach ( (array) ( $case['children'] ?? array() ) as $id => $ids ) {
			$this->assertSame( $ids, array_column( $this->find( $after['elements'], $id )['children'], 'id' ) );
		}
		foreach ( (array) ( $case['gone'] ?? array() ) as $id ) {
			$this->assertNull( $this->find( $after['elements'], $id ), $id );
		}
		$this->assertSame( $this->fixture['design'], $design, 'The design given is not changed.' );
	}
}
