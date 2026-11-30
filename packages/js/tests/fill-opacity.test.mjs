import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillWithOpacity } from '../dist/index.js';

// sanitizeSvg needs a DOMParser (a browser); what a fill-opacity does to a fill is a function of its own.
test( 'a fill-opacity makes the color a hex with alpha: #3858E9 at 0.15 is #3858E926', () => {
	assert.equal( fillWithOpacity( '#3858E9', '0.15' ), '#3858E926' );
	assert.equal( fillWithOpacity( '#3858e9', '0.5' ), '#3858e980' );
	assert.equal( fillWithOpacity( '#000000', '1' ), '#000000', 'opaque is the color itself' );
	assert.equal( fillWithOpacity( '#fff', '0.5' ), '#ffffff80', 'a short hex is made whole' );
	assert.equal( fillWithOpacity( '#f008', '0.5' ), '#ff000044', 'a hex with alpha: the two alphas multiply (0x88 is 0.533, half of it is 0.267)' );
	assert.equal( fillWithOpacity( '#3858E9', '15%' ), '#3858E926', 'a percentage' );
	assert.equal( fillWithOpacity( '#3858E9', '0' ), '#3858E900' );
} );

test( 'what is not a hex color, or an opacity that is not one, stays as it is', () => {
	assert.equal( fillWithOpacity( 'rgb(1,2,3)', '0.5' ), 'rgb(1,2,3)' );
	assert.equal( fillWithOpacity( '$primary', '0.5' ), '$primary', 'a color of the theme' );
	assert.equal( fillWithOpacity( 'none', '0.5' ), 'none' );
	assert.equal( fillWithOpacity( '#3858E9', null ), '#3858E9' );
	assert.equal( fillWithOpacity( '#3858E9', 'x' ), '#3858E9' );
	assert.equal( fillWithOpacity( '#3858E9', '2' ), '#3858E9', 'more than 1 is 1' );
} );
