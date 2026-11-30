import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axisOffset, axisWithOffset, reanchored, resolve } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/offsets.json', import.meta.url ), 'utf8' ) );
const plain = ( v ) => JSON.parse( JSON.stringify( v ) );

test( 'the offset of a mode is computed from the start (the fixtures PHP reads too)', () => {
	for ( const c of cases.offset ) {
		assert.equal( axisOffset( c.axis, c.size, c.total ), c.offset, c.name );
	}
} );

test( 'an offset typed in a mode is the start it is, in the unit of the start', () => {
	for ( const c of cases.withOffset ) {
		assert.equal( axisWithOffset( c.axis, c.offset, c.size, c.total ).start, c.start, c.name );
	}
} );

test( 'a box that changes size keeps the offset of the mode: the start is written again', () => {
	for ( const c of cases.reanchored ) {
		assert.equal( reanchored( c.axis, c.oldSize, c.newSize, c.oldTotal, c.newTotal ).start, c.start, c.name );
	}
} );

test( 'a block resolves to its start and its size (the mode is only a label), 100% is the whole box', () => {
	for ( const c of cases.resolve ) {
		const box = resolve( c.el, c.page, c.parent );
		assert.deepEqual( plain( { x: box.x, y: box.y, w: box.w, h: box.h } ), c.box, c.name );
	}
} );
