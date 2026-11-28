<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Svg;
use Camaleaun\Draw\Text;
use PHPUnit\Framework\TestCase;

/**
 * The height of a text is its lines, and its alignment comes from the page: the same cases as typography.test.mjs of the TypeScript package.
 */
final class TextTest extends TestCase {

	public function test_a_line_box_is_the_font_size_times_the_line_height() {
		$this->assertSame( 16.8, Text::line_box( null, null ) );
		$this->assertSame( 30.0, Text::line_box( 20, 1.5 ) );
		$this->assertSame( 16.8, Text::auto_height( array( 'type' => 'text' ) ) );
		$this->assertSame( 30.0, Text::auto_height( array( 'type' => 'text', 'size' => 20, 'lh' => 1.5 ) ) );
		$this->assertSame( 33.6, Text::auto_height( array( 'type' => 'text', 'runs' => array( array( 'text' => "a\nb" ) ) ) ) );
		$this->assertSame( 50.4, Text::auto_height( array( 'type' => 'text', 'text' => "a\nb\nc" ) ) );
		$this->assertSame( 16.8, Text::auto_height( array( 'type' => 'text', 'runs' => array( array( 'field' => 'name' ), array( 'text' => ' ' ) ) ) ) );
		$this->assertSame( 16.8, Text::auto_height( array( 'type' => 'text', 'runs' => array( array( 'text' => "a\nb" ) ), 'fit' => true ) ) );
	}

	public function test_a_text_is_auto_when_it_says_no_height() {
		$this->assertTrue( Text::is_auto_height( array( 'type' => 'text' ) ) );
		$this->assertFalse( Text::is_auto_height( array( 'type' => 'text', 'h' => 20 ) ) );
		$this->assertTrue( Text::is_auto_height( array( 'type' => 'text', 'layout' => array( 'h' => array( 'mode' => 'start' ), 'v' => array( 'mode' => 'center' ), 'ref' => 'page' ) ) ) );
		$this->assertFalse( Text::is_auto_height( array( 'type' => 'text', 'layout' => array( 'h' => array( 'mode' => 'start' ), 'v' => array( 'mode' => 'start', 'size' => '20pt' ), 'ref' => 'page' ) ) ) );
		$this->assertFalse( Text::is_auto_height( array( 'type' => 'text', 'layout' => array( 'h' => array( 'mode' => 'start' ), 'v' => array( 'mode' => 'stretch' ), 'ref' => 'page' ) ) ) );
		$this->assertFalse( Text::is_auto_height( array( 'type' => 'rect' ) ) );
	}

	public function test_in_a_stack_an_auto_text_takes_its_own_height() {
		$group = array( 'w' => 100, 'h' => 100, 'arrange' => 'stack', 'gap' => 4, 'children' => array(
			array( 'type' => 'text', 'w' => 100 ),
			array( 'type' => 'text', 'w' => 100 ),
			array( 'type' => 'text', 'w' => 100, 'h' => 10 ),
		) );
		$out = Svg::place_children( $group );
		$this->assertSame( array( 0.0, 20.8, 41.6 ), array_map( static function ( $c ) { return (float) $c['y']; }, $out ) );
		$this->assertSame( array( 16.8, 16.8, 10.0 ), array_map( static function ( $c ) { return (float) $c['h']; }, $out ) );
	}

	public function test_the_alignment_of_a_text_is_its_own_else_the_pages_else_left() {
		$this->assertSame( 'left', Text::align( array(), array() ) );
		$this->assertSame( 'center', Text::align( array(), array( 'textAlign' => 'center' ) ) );
		$this->assertSame( 'right', Text::align( array( 'align' => 'right' ), array( 'textAlign' => 'center' ) ) );
		$this->assertSame( 'left', Text::align( array( 'align' => 'left' ), array( 'textAlign' => 'center' ) ) );
		$this->assertSame( 'left', Text::align( array(), array( 'textAlign' => 'justify' ) ) );
	}
}
