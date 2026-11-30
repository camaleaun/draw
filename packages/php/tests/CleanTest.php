<?php
namespace Camaleaun\Draw\Tests;

use Camaleaun\Draw\Clean;
use Camaleaun\Draw\Page;
use Camaleaun\Draw\Paths;
use Camaleaun\Draw\Text;
use PHPUnit\Framework\TestCase;

/**
 * The strict cleaning: designs that are right come out the same, designs made to do harm come out clean.
 */
final class CleanTest extends TestCase {

	private function clean(): Clean {
		return new Clean(
			array(
				'upload_url'          => static function ( $url ) {
					return 0 === strpos( $url, 'https://example.test/uploads/' ) && ! preg_match( '#\.(php|svg|html?|js)$#i', $url );
				},
				'attachment_is_image' => static function ( $id ) {
					return 7 === $id;
				},
			)
		);
	}

	public function golden() {
		$out = array();
		foreach ( glob( __DIR__ . '/../../../tests/golden/*.json' ) as $file ) {
			$out[ basename( $file ) ] = array( $file );
		}
		return $out;
	}

	/**
	 * An inset (the same distance from both edges) is a mode of an axis that survives the cleaning, with the calc() of its size.
	 */
	public function test_an_inset_axis_is_kept() {
		$design = array(
			'page'     => array(
				'width'  => '297mm',
				'height' => '210mm',
			),
			'elements' => array(
				array(
					'id'     => 'r',
					'type'   => 'rect',
					'layout' => array(
						'h'   => array(
							'mode'  => 'inset',
							'start' => '16px',
							'size'  => 'calc(100% - 32px)',
						),
						'v'   => array(
							'mode'  => 'start',
							'start' => '0px',
							'size'  => '40px',
						),
						'ref' => 'page',
					),
				),
			),
		);
		$out    = $this->clean()->design( $design );
		$h      = $out['elements'][0]['layout']['h'];
		$this->assertSame( 'inset', $h['mode'] );
		$this->assertSame( '16px', $h['start'] );
		$this->assertSame( 'calc(100% - 32px)', $h['size'] );
	}

	/**
	 * @dataProvider golden
	 */
	public function test_a_golden_design_is_kept_as_it_is( $file ) {
		$design = json_decode( file_get_contents( $file ), true );
		$notes  = array();
		$clean  = $this->clean()->design( $design, $notes );
		$this->assertSame( array(), $notes );
		$this->assertArrayNotHasKey( 'version', $clean, 'A page with units says what it is.' );
		$back = Page::in_points( $clean );
		$this->assertEqualsWithDelta( $design['page']['safe'], $back['page']['safe'], 0.01 );
		unset( $design['page'], $design['version'], $back['page'], $back['version'] );
		$this->assertEquals( $design, $back );
	}

	public function test_a_type_the_host_adds_has_only_the_colors_it_names() {
		$design = array(
			'page'     => array( 'width' => '100px', 'height' => '100px' ),
			'elements' => array(
				array( 'id' => 'signature', 'type' => 'signature', 'x' => 1, 'y' => 2, 'w' => 120, 'h' => 40, 'color' => '$text', 'fill' => '#fff', 'paths' => array( array( 'd' => 'M0 0L1 1Z' ) ), 'onclick' => 'x' ),
			),
		);
		// By default there is no such type.
		$this->assertSame( array(), $this->clean()->design( $design )['elements'] );
		$host  = new Clean( array( 'types' => array( 'signature' => array( 'color' ) ) ) );
		$clean = $host->design( $design );
		$this->assertSame( 'signature', $clean['elements'][0]['type'] );
		$this->assertSame( '$text', $clean['elements'][0]['color'] );
		$this->assertSame( 120.0, (float) $clean['elements'][0]['w'] );
		foreach ( array( 'fill', 'paths', 'onclick' ) as $key ) {
			$this->assertArrayNotHasKey( $key, $clean['elements'][0], $key );
		}
	}

	public function test_path_data_is_commands_and_numbers_only() {
		foreach ( array( 'M0 0L100 0L100 40L0 40Z', 'M0 0 10 10 20 0z', 'M10 10a2 2 0 011-1.5', 'M.5.5L1e2 3.5e-1', "M0,0 L10,10\n20,20" ) as $good ) {
			$this->assertTrue( Paths::is_data( $good ), $good );
		}
		foreach ( array( '', 'L0 0', 'M0 0<script>alert(1)</script>', 'M0 0 onload=alert(1)', 'M0 0L1e999 5', 'M0 0L999999 5', 'M0 0L10', 'M0 0X5 5', 'M0 0L5 5 url(#x)', 'M0 0A1 1 0 2 1 5 5', 'M0 0Z5', str_repeat( 'M0 0L1 1', 3000 ), 'M0 0L' . str_repeat( '9', 40 ) . ' 5' ) as $bad ) {
			$this->assertFalse( Paths::is_data( $bad ), substr( $bad, 0, 40 ) );
		}
	}

	public function test_a_drawing_keeps_only_valid_paths_and_a_preferred_size() {
		$d = Paths::drawing( array( 'vw' => 24, 'vh' => 24, 'w' => 512, 'h' => 512, 'paths' => array( array( 'd' => 'M0 0L1 1Z' ), array( 'd' => 'M0 0<script>' ), array( 'd' => 'M0 0L5 5Z', 'fill' => 'url(javascript:1)' ), array( 'd' => 'M0 0L5 5Z', 'fill' => '$text', 'rule' => 'evenodd' ) ) ) ); // phpcs:ignore
		$this->assertCount( 3, $d['paths'] );
		$this->assertArrayNotHasKey( 'fill', $d['paths'][1] );
		$this->assertSame( '$text', $d['paths'][2]['fill'] );
		$this->assertEquals( 512, $d['w'] );
		// The size that was given is kept, also when it is the viewBox itself (decision 0010); with only one of the two there is none.
		$same = Paths::drawing( array( 'vw' => 24, 'vh' => 24, 'w' => 24, 'h' => 24, 'paths' => array( array( 'd' => 'M0 0L1 1Z' ) ) ) );
		$this->assertEquals( array( 24, 24 ), array( $same['w'], $same['h'] ) );
		$this->assertArrayNotHasKey( 'w', Paths::drawing( array( 'vw' => 24, 'vh' => 24, 'w' => 24, 'paths' => array( array( 'd' => 'M0 0L1 1Z' ) ) ) ) );
		$this->assertNull( Paths::drawing( array( 'vw' => 99999, 'vh' => 4, 'paths' => array( array( 'd' => 'M0 0L1 1Z' ) ) ) ) );
	}

	public function test_a_design_made_to_do_harm_is_cleaned() {
		$img = static function ( $id, $src ) {
			return array( 'id' => $id, 'type' => 'image', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10, 'src' => $src ); // phpcs:ignore
		};
		$design = array(
			'page'     => array( 'w' => 841.89, 'h' => 595.28, 'bg' => 'url(javascript:alert(1))', 'safe' => 28 ),
			'colors'   => array( 'text' => array( 'name' => '<b>Text</b>', 'light' => '#1B1F2E' ), 'evil' => array( 'name' => 'x', 'light' => 'red;background:url(//evil)' ) ),
			'onload'   => 'alert(1)',
			'elements' => array(
				array( 'id' => 'a', 'type' => 'script', 'x' => 0, 'y' => 0, 'w' => 5, 'h' => 5 ),
				array( 'id' => 'b', 'type' => 'text', 'x' => '1e999', 'y' => 'abc', 'w' => 100, 'h' => 20, 'onclick' => 'alert(1)', 'style' => 'background:url(javascript:alert(1))', 'font' => "Arial';}</style><script>alert(1)</script>", 'color' => 'expression(alert(1))', 'weight' => 99999, 'size' => 14, 'runs' => array( array( 'text' => '<script>alert(1)</script>Hello <img src=x onerror=alert(1)>, ' ), array( 'field' => 'name"><script>' ), array( 'field' => 'name' ) ) ), // phpcs:ignore
				$img( 'c', 'javascript:alert(1)' ),
				$img( 'd', 'data:image/png;base64,AAAA' ),
				$img( 'e', 'https://evil.example/x.png' ),
				$img( 'f', 'https://example.test/uploads/shell.php' ),
				$img( 'g', 'https://example.test/uploads/logo.png' ),
				array( 'id' => 'h', 'type' => 'svg', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10, 'vw' => 100, 'vh' => 100, 'markup' => '<svg onload=alert(1)>', 'paths' => array( array( 'd' => 'M0 0L5 5Z' ), array( 'd' => 'M0 0<script>' ) ) ), // phpcs:ignore
			),
		);
		$notes = array();
		$clean = $this->clean()->design( $design, $notes );
		$json  = json_encode( $clean );
		$this->assertArrayNotHasKey( 'onload', $clean );
		$this->assertSame( '', $clean['page']['backgroundColor'] );
		$this->assertSame( array( 'text' ), array_keys( $clean['colors'] ) );
		$this->assertSame( 'Text', $clean['colors']['text']['name'] );
		foreach ( array( '<script', 'onerror', 'onclick', 'javascript:', 'expression(', 'url(', 'onload', 'evil.example', 'data:image', 'shell.php' ) as $forbidden ) {
			$this->assertStringNotContainsString( $forbidden, $json, $forbidden );
		}
		$by = array_column( $clean['elements'], null, 'id' );
		$this->assertArrayNotHasKey( 'a', $by );
		$this->assertArrayNotHasKey( 'x', $by['b'] );
		$this->assertSame( 900, $by['b']['weight'] );
		$this->assertSame( 'Hello , ', $by['b']['runs'][0]['text'] );
		foreach ( array( 'c', 'd', 'e', 'f' ) as $id ) {
			$this->assertSame( '', $by[ $id ]['src'], $id );
		}
		$this->assertSame( 'https://example.test/uploads/logo.png', $by['g']['src'] );
		$this->assertCount( 1, $by['h']['paths'] );
		$this->assertArrayNotHasKey( 'markup', $by['h'] );
		$this->assertSame( 1, $notes['elements'] );
		$this->assertSame( 4, $notes['pictures'] );
		$this->assertSame( 1, $notes['paths'] );
	}

	public function test_what_is_not_a_design_is_refused_and_a_big_one_is_cut() {
		$this->assertNull( $this->clean()->design( 'text' ) );
		$this->assertNull( $this->clean()->design( array( 'elements' => array() ) ) );
		$big = array( 'page' => array( 'w' => 100, 'h' => 100 ), 'elements' => array() ); // phpcs:ignore
		for ( $i = 0; $i < 400; $i++ ) {
			$big['elements'][] = array( 'id' => 'r' . $i, 'type' => 'rect', 'x' => $i, 'y' => 0, 'w' => 1, 'h' => 1 ); // phpcs:ignore
		}
		$this->assertCount( Clean::MAX_ELEMENTS, $this->clean()->design( $big )['elements'] );
		$big['elements'][0]['name'] = str_repeat( 'x', 3 * 1048576 );
		$this->assertNull( $this->clean()->design( $big ) );
	}

	public function test_the_page_is_kept_with_units() {
		$old   = array( 'version' => 1, 'page' => array( 'w' => 841.89, 'h' => 595.28, 'bg' => '$background', 'safe' => 28.35 ), 'elements' => array() ); // phpcs:ignore
		$clean = $this->clean()->design( $old );
		$this->assertSame( array( 'width' => '297mm', 'height' => '210mm', 'backgroundColor' => '$background', 'safe' => '10mm' ), $clean['page'] ); // phpcs:ignore
		$this->assertArrayNotHasKey( 'version', $clean );
		$this->assertSame( $clean['page'], $this->clean()->design( $clean )['page'] );
		// What an earlier version wrote (a point as px) is read as it was.
		$earlier = $this->clean()->design( array( 'page' => array( 'width' => '841.89px', 'height' => '595.28px' ), 'elements' => array() ) );
		$this->assertSame( '297mm', $earlier['page']['width'] );
		// No safe margin written when there is none, and it is read as 0.
		$none = $this->clean()->design( array( 'page' => array( 'w' => 841.89, 'h' => 595.28, 'bg' => '$background', 'safe' => 0 ), 'elements' => array() ) );
		$this->assertSame( array( 'width' => '297mm', 'height' => '210mm', 'backgroundColor' => '$background' ), $none['page'] ); // phpcs:ignore
		$this->assertSame( 0.0, (float) Page::in_points( $none )['page']['safe'] );
		// Read back in points to the hundredth: 297mm by 210mm is 841.89 by 595.28.
		$points = Page::in_points( $clean )['page'];
		$this->assertSame( 841.89, $points['w'] );
		$this->assertSame( 595.28, $points['h'] );
	}

	public function test_the_size_of_a_page_is_in_the_unit_that_makes_it_round() {
		$this->assertSame( array( '297mm', '210mm' ), Page::size( 841.89, 595.28 ), 'An A4.' );
		$this->assertSame( array( '210mm', '297mm' ), Page::size( 595.28, 841.89 ), 'An A4, upright.' );
		$this->assertSame( array( '11in', '8.5in' ), Page::size( 792, 612 ), 'A letter.' );
		$this->assertSame( array( '148mm', '210mm' ), Page::size( 419.53, 595.28 ), 'An A5.' );
		$this->assertSame( array( '100mm', '100mm' ), Page::size( 283.47, 283.47 ), 'A custom one in mm.' );
		$this->assertSame( array( '800px', '600px' ), Page::size( 800, 600 ), 'None of the units is round: px.' );
		$this->assertSame( array( '812.3px', '600px' ), Page::size( 812.3, 600 ) );
	}

	public function test_a_color_may_have_no_light_value() {
		$design = array(
			'page'     => array( 'width' => '100mm', 'height' => '100mm' ),
			'colors'   => array(
				'none'  => array( 'name' => 'None', 'light' => '' ),
				'noval' => array( 'name' => 'No value' ),
				'bad'   => array( 'name' => 'Bad', 'light' => 'red;background:url(//evil)' ),
				'ok'    => array( 'name' => 'Ok', 'light' => '#112233', 'dark' => '#ffffff' ),
			),
			'elements' => array(),
		);
		$clean  = $this->clean()->design( $design );
		$this->assertSame( array( 'none', 'noval', 'ok' ), array_keys( $clean['colors'] ) );
		$this->assertSame( '', $clean['colors']['none']['light'] );
		$this->assertSame( '#112233', $clean['colors']['ok']['light'] );
	}

	public function test_a_color_may_point_at_another() {
		$design = array(
			'page'     => array( 'width' => '100mm', 'height' => '100mm' ),
			'colors'   => array( 'fundo' => array( 'name' => 'Fundo', 'light' => '$branco', 'dark' => '$preto' ) ),
			'elements' => array(),
		);
		$clean  = $this->clean()->design( $design );
		$this->assertSame( '$branco', $clean['colors']['fundo']['light'] );
		$this->assertSame( '$preto', $clean['colors']['fundo']['dark'] );
	}

	public function test_a_corner_radius_may_be_a_percentage_and_a_color_may_be_the_current_one() {
		$design = array(
			'page'     => array( 'width' => '100mm', 'height' => '100mm' ),
			'elements' => array(
				array( 'id' => 'r', 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10, 'radius' => array( '25%', 12, '90%', 'abc' ), 'fill' => 'CURRENTCOLOR', 'stroke' => '#00000000' ),
			),
		);
		$clean  = $this->clean()->design( $design );
		$rect   = $clean['elements'][0];
		$this->assertSame( array( '25%', 12, '50%', 0 ), $rect['radius'] );
		$this->assertSame( 'currentColor', $rect['fill'] );
		$this->assertSame( '#00000000', $rect['stroke'] );
	}

	public function test_the_padding_of_a_group_is_a_number_or_an_object_with_its_sides() {
		$padding = function ( $value ) {
			return $this->clean()->element( $this->group( 'g', array(), array( 'arrange' => 'stack', 'padding' => $value ) ) )['padding'] ?? null;
		};
		$this->assertSame( 12, $padding( 12 ) );
		$this->assertSame( array( 'top' => 0, 'right' => 4, 'left' => 4 ), $padding( array( 'left' => 4, 'right' => 4, 'top' => 0, 'bottom' => 'x', 'middle' => 9 ) ), 'The sides that are said and are numbers, in the order top, right, bottom, left; what is not a side or not a number is left out.' );
		$this->assertSame( 5000, $padding( array( 'top' => 9000, 'left' => 1 ) )['top'], 'A side is 0 to 5000.' );
		$this->assertSame( 0, $padding( array( 'left' => -5, 'top' => 1 ) )['left'] );
		$this->assertNull( $padding( array( 'middle' => 1 ) ), 'An object with no side says nothing.' );
	}

	public function test_a_corner_radius_may_be_a_length_in_rem() {
		$design = array(
			'page'     => array( 'width' => '100mm', 'height' => '100mm' ),
			'elements' => array(
				array( 'id' => 'r', 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10, 'radius' => array( 0, '1.5rem', '50rem', '-2rem' ) ),
			),
		);
		$this->assertSame( array( 0, '1.5rem', '50rem', 0 ), $this->clean()->design( $design )['elements'][0]['radius'], 'A length in rem is kept as it is said; a negative one is 0.' );
	}

	public function test_a_corner_shape_is_one_for_all_corners_or_one_for_each() {
		$shape = function ( $corner ) {
			return $this->clean()->element( array( 'id' => 'r', 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10, 'corner' => $corner ) );
		};
		$this->assertSame( 'bevel', $shape( 'bevel' )['corner'] );
		$this->assertArrayNotHasKey( 'corner', $shape( 'wavy' ) );
		$this->assertSame( array( 'bottomRight' => 'scoop', 'bottomLeft' => 'notch' ), $shape( array( 'bottomLeft' => 'notch', 'bottomRight' => 'scoop', 'topLeft' => 'round', 'topRight' => 'wavy', 'center' => 'bevel' ) )['corner'], 'By corner: only the corners that are not round, in the order of the corners, and only the shapes there are.' );
		$this->assertArrayNotHasKey( 'corner', $shape( array( 'topLeft' => 'round' ) ), 'All round says nothing.' );
	}

	private function group( $id, array $children = array(), array $more = array() ) {
		return array(
			'id'       => $id,
			'type'     => 'group',
			'x'        => 10,
			'y'        => 10,
			'w'        => 200,
			'h'        => 100,
			'fill'     => '#ffffff',
			'children' => $children,
		) + $more;
	}

	public function test_a_group_has_its_own_box_and_what_is_in_it() {
		$notes = array();
		$out   = $this->clean()->element(
			$this->group(
				'group-1',
				array(
					array(
						'id'     => 'group-1-rect-1',
						'type'   => 'rect',
						'w'      => 50,
						'h'      => 20,
						'layout' => array(
							'ref' => 'parent',
							'h'   => array( 'mode' => 'start', 'start' => '5pt', 'size' => '40pt' ),
							'v'   => array( 'mode' => 'start', 'start' => '5pt', 'size' => '20pt' ),
						),
					),
				),
				array( 'clip' => true, 'stroke' => '#000000', 'radius' => array( 8, '25%' ) )
			),
			$notes
		);
		$this->assertSame( 'group', $out['type'] );
		$this->assertTrue( $out['clip'] );
		$this->assertSame( array( 8, '25%' ), $out['radius'] );
		$this->assertSame( 'parent', $out['children'][0]['layout']['ref'] );
		$this->assertSame( 'group-1-rect-1', $out['children'][0]['id'] );
		$out = $this->clean()->element( $this->group( 'group-2' ) );
		$this->assertArrayNotHasKey( 'clip', $out, 'Not clipping is the default: only the exception is written.' );
	}

	public function test_a_group_does_not_hold_the_code_the_verification_or_the_signature() {
		$notes = array();
		$design = $this->clean()->design(
			array(
				'page'     => array( 'w' => 800, 'h' => 600 ),
				'elements' => array(
					$this->group(
						'group-1',
						array(
							array( 'id' => 'a', 'type' => 'qr', 'w' => 10, 'h' => 10 ),
							array( 'id' => 'b', 'type' => 'verification', 'w' => 10, 'h' => 10 ),
							array( 'id' => 'c', 'type' => 'image', 'slot' => 'signature', 'src' => '' ),
							array( 'id' => 'd', 'type' => 'rect', 'w' => 10, 'h' => 10 ),
						)
					),
				),
			),
			$notes
		);
		$this->assertSame( array( 'd' ), array_column( $design['elements'][0]['children'], 'id' ) );
		$this->assertSame( 3, $notes['elements'] );
	}

	public function test_groups_go_three_deep_and_all_the_elements_are_300() {
		$deep = array( 'id' => 'g4', 'type' => 'rect', 'w' => 1, 'h' => 1 );
		$tree = $this->group( 'g1', array( $this->group( 'g2', array( $this->group( 'g3', array( $this->group( 'g4', array( $deep ) ) ) ) ) ) ) );
		$out  = $this->clean()->design(
			array(
				'page'     => array( 'w' => 800, 'h' => 600 ),
				'elements' => array( $tree ),
			)
		);
		$g3 = $out['elements'][0]['children'][0]['children'][0];
		$this->assertSame( 'g3', $g3['id'] );
		$this->assertSame( array(), $g3['children'][0]['children'], 'The fourth level of groups is empty.' );
		$many = array();
		for ( $i = 0; $i < 200; $i++ ) {
			$many[] = array( 'id' => 'a' . $i, 'type' => 'rect', 'w' => 1, 'h' => 1 );
		}
		$out   = $this->clean()->design(
			array(
				'page'     => array( 'w' => 800, 'h' => 600 ),
				'elements' => array_merge( $many, array( $this->group( 'g', $many ) ) ),
			)
		);
		$count = 0;
		$walk  = static function ( $list ) use ( &$walk, &$count ) {
			foreach ( $list as $el ) {
				++$count;
				$walk( $el['children'] ?? array() );
			}
		};
		$walk( $out['elements'] );
		$this->assertSame( 300, $count );
	}

	public function test_a_group_may_be_a_row_or_a_stack_and_its_elements_may_grow() {
		$out = $this->clean()->element(
			$this->group(
				'g',
				array( array( 'id' => 'a', 'type' => 'rect', 'w' => 10, 'h' => 10, 'grow' => 2 ) ),
				array( 'arrange' => 'row', 'gap' => 8, 'padding' => 12, 'justify' => 'between', 'align' => 'stretch' )
			)
		);
		$this->assertSame( 'row', $out['arrange'] );
		$this->assertSame( array( 8, 12, 'between', 'stretch' ), array( $out['gap'], $out['padding'], $out['justify'], $out['align'] ) );
		$grid = $this->clean()->element( $this->group( 'g', array(), array( 'arrange' => 'grid', 'columns' => 3, 'gap' => 4 ) ) );
		$this->assertSame( array( 'grid', 3 ), array( $grid['arrange'], $grid['columns'] ) );
		$this->assertEquals( 2, $out['children'][0]['grow'] );
		$free = $this->clean()->element( $this->group( 'g', array(), array( 'arrange' => 'diagonal', 'gap' => 8, 'justify' => 'center' ) ) );
		$this->assertArrayNotHasKey( 'arrange', $free, 'Only row, stack and grid; what a free group has no use for is not kept.' );
		$this->assertArrayNotHasKey( 'gap', $free );
		$this->assertArrayNotHasKey( 'justify', $free );
	}

	public function test_a_line_height_and_a_letter_spacing_may_have_a_unit() {
		$out = $this->clean()->element(
			array(
				'id'   => 'a',
				'type' => 'text',
				'lh'   => '120%',
				'ls'   => '2px',
			)
		);
		$this->assertSame( array( '120%', '2px' ), array( $out['lh'], $out['ls'] ) );
		$old = $this->clean()->element(
			array(
				'id'   => 'b',
				'type' => 'text',
				'lh'   => 1.4,
				'ls'   => 0.5,
			)
		);
		$this->assertSame( array( 1.4, 0.5 ), array( $old['lh'], $old['ls'] ), 'The numbers of earlier files stay numbers.' );
		$bare = $this->clean()->element(
			array(
				'id'   => 'c',
				'type' => 'text',
				'ls'   => '5',
				'lh'   => '1.5lh',
			)
		);
		$this->assertSame( array( '5%', '1.5lh' ), array( $bare['ls'], $bare['lh'] ), 'A spacing with no unit is a percentage.' );
		$em = $this->clean()->element(
			array(
				'id'   => 'e',
				'type' => 'text',
				'ls'   => '0.05em',
				'lh'   => '1.4em',
			)
		);
		$this->assertSame( array( '0.05em', '1.4em' ), array( $em['ls'], $em['lh'] ), 'em is the font size.' );
		$this->assertArrayNotHasKey( 'ls', $this->clean()->element( array( 'id' => 'f', 'type' => 'text', 'ls' => '5em' ) ), 'A spacing of 5em is out of range.' );
		$bad = $this->clean()->element(
			array(
				'id'   => 'd',
				'type' => 'text',
				'lh'   => '999999px',
				'ls'   => 'calc(1px)',
			)
		);
		$plain = $this->clean()->element(
			array(
				'id'   => 'e',
				'type' => 'text',
				'lh'   => '1.3',
			)
		);
		$this->assertSame( 1.3, $plain['lh'], 'A line height with no unit is a multiplier, a number.' );
		$this->assertArrayNotHasKey( 'lh', $bad, 'Out of range.' );
		$this->assertArrayNotHasKey( 'ls', $bad, 'Not a length.' );
	}

	/**
	 * The unit a margin was written in is the unit it is kept in: a safe margin of 24pt is not turned into 8.47mm by saving.
	 */
	public function test_a_margin_keeps_the_unit_it_was_written_in() {
		$cases = array(
			'9.5mm'  => '9.5mm',
			'24pt'   => '24px',
			'0.4in'  => '0.4in',
			'1.25cm' => '1.25cm',
			'12px'   => '12px',
			'8.47mm' => '8.47mm',
		);
		foreach ( $cases as $written => $kept ) {
			$design = array(
				'page'     => array( 'width' => '297mm', 'height' => '210mm', 'safe' => $written ),
				'elements' => array( array( 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10 ) ),
			);
			$clean  = $this->clean()->design( $design );
			$this->assertSame( $kept, $clean['page']['safe'], "safe $written" );
			$this->assertArrayNotHasKey( 'safeUnit', $clean['page'], 'The unit is in the length, not beside it.' );
		}
		// What has no unit is in millimeters, as it always was, and none is written for no margin.
		$none = $this->clean()->design( array( 'page' => array( 'width' => '297mm', 'height' => '210mm' ), 'elements' => array( array( 'type' => 'rect', 'x' => 0, 'y' => 0, 'w' => 10, 'h' => 10 ) ) ) );
		$this->assertArrayNotHasKey( 'safe', $none['page'] );
		// The model form keeps the unit beside the number, as the editor's does.
		$points = Page::in_points( array( 'page' => array( 'width' => '297mm', 'height' => '210mm', 'safe' => '24pt' ) ) )['page'];
		$this->assertSame( 24.0, (float) $points['safe'] );
		$this->assertSame( 'pt', $points['safeUnit'] );
		$this->assertSame( '24px', Page::stored( $points )['safe'] );
	}

	/**
	 * A font size is a number of points or a length with its unit (px, pt, mm, cm, in), kept as it was written: the unit is in the length, as a margin's, a line height's and a
	 * letter spacing's are. A length outside 1 to 1000 points, or with another unit, is dropped; a number keeps every decimal it has.
	 */
	public function test_a_font_size_may_be_a_length_with_its_unit() {
		$text = static function ( $size ) {
			return array(
				'page'     => array( 'width' => '297mm', 'height' => '210mm' ),
				'elements' => array( array( 'id' => 'a', 'type' => 'text', 'x' => 0, 'y' => 0, 'w' => 100, 'h' => 20, 'runs' => array( array( 'text' => 'Hi' ) ), 'size' => $size ) ),
			);
		};
		$kept = array(
			'12.47246mm'    => '12.47246mm',
			'4.4mm'         => '4.4mm',
			'16px'          => '16px',
			'12.5pt'        => '12.5px',
			'0.5in'         => '0.5in',
			'1cm'           => '1cm',
			'4.123456789mm' => '4.12345679mm',
			' 4.4 MM '      => '4.4mm',
		);
		foreach ( $kept as $written => $expected ) {
			$out = $this->clean()->design( $text( $written ) )['elements'][0];
			$this->assertSame( $expected, $out['size'], $written );
			$this->assertArrayNotHasKey( 'sizeUnit', $out );
		}
		foreach ( array( '1.5em', '50%', '0mm', '-3mm', '100in', '0.1mm', 'abc', '' ) as $dropped ) {
			$this->assertArrayNotHasKey( 'size', $this->clean()->design( $text( $dropped ) )['elements'][0], $dropped );
		}
		// A number is points, as it always was, with every decimal and in its range.
		$this->assertSame( 12.47246, $this->clean()->design( $text( 12.47246 ) )['elements'][0]['size'] );
		$this->assertSame( 12.12345679, $this->clean()->design( $text( 12.12345679 ) )['elements'][0]['size'] );
		$this->assertSame( 1000, $this->clean()->design( $text( 5000 ) )['elements'][0]['size'] );
		// What is read back: points.
		$this->assertSame( 12.47246, Text::font_size( '4.4mm' ) );
		$this->assertSame( 16.0, Text::font_size( null ) );
		$this->assertSame( 12.5, Text::font_size( 12.5 ) );
		$this->assertSame( 36.0, Text::font_size( '0.5in' ) );
		$this->assertSame( 10.0, Text::font_size( '2em', 10 ) );
	}

	/**
	 * The page has no text alignment of its own (the host decides what a text with none takes); and a text with no height stays with none.
	 */
	public function test_the_page_keeps_no_text_alignment() {
		$design = static function ( $align ) {
			return array(
				'page'     => array( 'width' => '297mm', 'height' => '210mm', 'textAlign' => $align ),
				'elements' => array( array( 'id' => 'a', 'type' => 'text', 'x' => 0, 'y' => 0, 'w' => 100, 'runs' => array( array( 'text' => 'Hi' ) ) ) ),
			);
		};
		$this->assertArrayNotHasKey( 'textAlign', $this->clean()->design( $design( 'center' ) )['page'] );
		$this->assertArrayNotHasKey( 'bleed', $this->clean()->design( array( 'page' => array( 'width' => '297mm', 'height' => '210mm', 'bleed' => '3mm' ), 'elements' => array() ) )['page'], 'There is no bleed.' );
		$this->assertArrayNotHasKey( 'h', $this->clean()->design( $design( 'left' ) )['elements'][0], 'No height is Auto: it stays so.' );
	}

	/**
	 * The vertical position of a text is kept when it is top, center or bottom (and top, the default, is not written).
	 */
	public function test_the_vertical_position_of_a_text_is_kept_when_it_is_valid() {
		$text = static function ( $extra ) {
			return array(
				'page'     => array( 'width' => '297mm', 'height' => '210mm' ),
				'elements' => array( array_merge( array( 'id' => 't', 'type' => 'text', 'x' => 0, 'y' => 0, 'w' => 100, 'h' => 50, 'runs' => array( array( 'text' => 'Hi' ) ) ), $extra ) ),
			);
		};
		$this->assertSame( 'bottom', $this->clean()->design( $text( array( 'verticalAlign' => 'bottom' ) ) )['elements'][0]['verticalAlign'] );
		$this->assertSame( 'center', $this->clean()->design( $text( array( 'verticalAlign' => 'center' ) ) )['elements'][0]['verticalAlign'] );
		$this->assertArrayNotHasKey( 'verticalAlign', $this->clean()->design( $text( array( 'verticalAlign' => 'top' ) ) )['elements'][0] );
		$this->assertArrayNotHasKey( 'verticalAlign', $this->clean()->design( $text( array( 'verticalAlign' => 'middle' ) ) )['elements'][0] );
	}

	/**
	 * The origin of the viewBox of an svg is kept when it is not 0 (within the limits), and not written when it is 0.
	 */
	public function test_the_origin_of_the_viewbox_is_kept_when_it_is_not_zero() {
		$svg   = static function ( $extra ) {
			return array(
				'page'     => array( 'width' => '297mm', 'height' => '210mm' ),
				'elements' => array( array_merge( array( 'id' => 's', 'type' => 'svg', 'x' => 0, 'y' => 0, 'w' => 24, 'h' => 24, 'vw' => 24, 'vh' => 24, 'paths' => array( array( 'd' => 'M0 0L10 10Z' ) ) ), $extra ) ),
			);
		};
		$clean = $this->clean()->design( $svg( array( 'vx' => -2, 'vy' => 3.5 ) ) );
		$this->assertSame( -2, $clean['elements'][0]['vx'] );
		$this->assertSame( 3.5, $clean['elements'][0]['vy'] );
		$none = $this->clean()->design( $svg( array( 'vx' => 0, 'vy' => '0' ) ) );
		$this->assertArrayNotHasKey( 'vx', $none['elements'][0] );
		$this->assertArrayNotHasKey( 'vy', $none['elements'][0] );
		$far = $this->clean()->design( $svg( array( 'vx' => 999999 ) ) );
		$this->assertSame( \Camaleaun\Draw\Paths::MAX_VIEWBOX, $far['elements'][0]['vx'], 'within the limit' );
		$bad = $this->clean()->design( $svg( array( 'vx' => 'abc' ) ) );
		$this->assertArrayNotHasKey( 'vx', $bad['elements'][0] );
	}
}
