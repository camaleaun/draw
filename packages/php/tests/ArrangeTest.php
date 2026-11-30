<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Names;
use PHPUnit\Framework\TestCase;

/**
 * A group that is free again is written free: the same as the JavaScript package.
 */
final class ArrangeTest extends TestCase {

	public function test_a_group_made_free_again_is_written_free() {
		$freed = array( 'type' => 'group', 'x' => 0, 'y' => 0, 'w' => 100, 'h' => 50, 'arrange' => null, 'justify' => 'end', 'align' => 'center', 'gap' => 4 );
		$attrs = Names::to_attrs( $freed );
		$this->assertArrayNotHasKey( 'arrange', $attrs );
		$this->assertArrayNotHasKey( 'justify', $attrs );
		$this->assertArrayNotHasKey( 'align', $attrs );
		$this->assertArrayNotHasKey( 'arrange', Names::from_attrs( $attrs, null, false, 'group' ) );
	}
}
