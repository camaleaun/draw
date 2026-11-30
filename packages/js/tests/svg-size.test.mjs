import { test } from 'node:test';
import assert from 'node:assert/strict';
import { shownSize } from '../dist/index.js';

// sanitizeSvg needs a DOMParser (a browser); the decision about the size the code says is a function of its own.
test( 'the width and the height of a pasted SVG are kept, also when they are the viewBox itself (decision 0010)', () => {
	assert.deepEqual( shownSize( '117', '57', 117, 57 ), { w: 117, h: 57 } );
	assert.deepEqual( shownSize( '300px', '150', 24, 12 ), { w: 300, h: 150 } );
	assert.deepEqual( shownSize( ' 96 ', ' 96px ', 24, 24 ), { w: 96, h: 96 } );
} );

test( 'a pasted SVG that says no usable width and height has none: the viewBox decides', () => {
	assert.equal( shownSize( null, null, 842, 842 ), null );
	assert.equal( shownSize( '100', null, 24, 12 ), null, 'both or none' );
	assert.equal( shownSize( '100%', '100%', 24, 12 ), null, 'a percentage is no size' );
	assert.equal( shownSize( '0', '10', 24, 12 ), null );
	assert.equal( shownSize( '99999', '10', 24, 12 ), null, 'too big' );
} );
