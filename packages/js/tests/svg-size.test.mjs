import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shownSize, sizeLengths } from '../dist/index.js';

// sanitizeSvg needs a DOMParser (a browser); the decision about the size the code says is a function of its own.
test( 'the width and the height of a pasted SVG are kept, also when they are the viewBox itself (decision 0010)', () => {
	assert.deepEqual( shownSize( '117', '57', 117, 57 ), { w: 117, h: 57 } );
	assert.deepEqual( shownSize( '300px', '150', 24, 12 ), { w: 300, h: 150 } );
	assert.deepEqual( shownSize( ' 96 ', ' 96px ', 24, 24 ), { w: 96, h: 96 } );
} );

test( 'a width and a height in mm, cm, in or pt are lengths: they are kept in the model\'s unit (a pixel is a point; the same factors as every other length)', () => {
	assert.deepEqual( shownSize( '30mm', '15mm', 24, 12 ), { w: 85.0395, h: 42.51975 } );
	assert.deepEqual( shownSize( '1in', '0.5in', 24, 12 ), { w: 72, h: 36 } );
	assert.deepEqual( shownSize( '2cm', '1cm', 24, 12 ), { w: 56.693, h: 28.3465 } );
	assert.deepEqual( shownSize( '12pt', '6pt', 24, 12 ), { w: 12, h: 6 } );
	assert.deepEqual( shownSize( '30MM', '15 mm', 24, 12 ), { w: 85.0395, h: 42.51975 }, 'case and spaces' );
	assert.equal( shownSize( '30mm', '15', 24, 12 ).w, 85.0395, 'units may differ' );
	assert.equal( shownSize( '30mm', '15', 24, 12 ).h, 15 );
} );

test( 'a pasted SVG that says no usable width and height has none: the viewBox decides', () => {
	assert.equal( shownSize( null, null, 842, 842 ), null );
	assert.equal( shownSize( '100', null, 24, 12 ), null, 'both or none' );
	assert.equal( shownSize( '100%', '100%', 24, 12 ), null, 'a percentage is no size' );
	assert.equal( shownSize( '2em', '1em', 24, 12 ), null, 'em, rem, vw have no size of their own' );
	assert.equal( shownSize( 'auto', '10mm', 24, 12 ), null, 'both or none' );
	assert.equal( shownSize( '0', '10', 24, 12 ), null );
	assert.equal( shownSize( '99999', '10', 24, 12 ), null, 'too big' );
} );

// What the code says on each side is what the person meant: a length keeps its unit (it is shown as it was written), a percentage is a Fill, and a side that says none (or `auto`) says none:
// the viewBox decides that side. Each side is its own: width 100% with no height is a Fill with an auto height.
test( 'each side of a pasted SVG keeps the length it said, with its unit', () => {
	assert.deepEqual( sizeLengths( '117', '57' ), { width: '117px', height: '57px' } );
	assert.deepEqual( sizeLengths( '30mm', '1.5 in' ), { width: '30mm', height: '1.5in' } );
	assert.deepEqual( sizeLengths( '100%', '100%' ), { width: '100%', height: '100%' } );
	assert.deepEqual( sizeLengths( '50%', null ), { width: '50%' }, 'a side that says none says none' );
	assert.deepEqual( sizeLengths( null, '40PX' ), { height: '40px' } );
	assert.deepEqual( sizeLengths( 'auto', '10pt' ), { height: '10pt' }, 'auto is none' );
	assert.deepEqual( sizeLengths( '2em', '0' ), {}, 'em has no size of its own, 0 is no size' );
	assert.deepEqual( sizeLengths( null, null ), {} );
} );
