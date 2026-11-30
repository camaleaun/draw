import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { axisOffset, axisWithOffset, insetValid, shownMode, lockedSide, layoutFrom, reanchored, resolve } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/offsets.json', import.meta.url ), 'utf8' ) );
const plain = ( v ) => JSON.parse( JSON.stringify( v ) );

test( 'the offset of a mode is computed from the start (the fixtures PHP reads too)', () => {
	for ( const c of cases.offset ) {
		assert.equal( axisOffset( c.axis, c.size, c.total ), c.offset, c.name );
	}
} );

test( 'an offset typed in a mode is the start it is, in the unit of the start', () => {
	for ( const c of cases.withOffset ) {
		const out = axisWithOffset( c.axis, c.offset, c.size, c.total );
		assert.equal( out.start, c.start, c.name );
		if ( c.sizeText ) {
			assert.equal( out.size, c.sizeText, c.name );
		}
	}
} );

test( 'a box that changes size keeps the offset of the mode: the start is written again', () => {
	for ( const c of cases.reanchored ) {
		const out = reanchored( c.axis, c.oldSize, c.newSize, c.oldTotal, c.newTotal );
		assert.equal( out.start, c.start, c.name );
		if ( c.sizeText ) {
			assert.equal( out.size, c.sizeText, c.name );
		}
	}
} );

test( 'a block resolves to its start and its size (the mode is only a label), 100% is the whole box', () => {
	for ( const c of cases.resolve ) {
		const box = resolve( c.el, c.page, c.parent );
		assert.deepEqual( plain( { x: box.x, y: box.y, w: box.w, h: box.h } ), c.box, c.name );
	}
} );

test( 'an inset is valid while the size is the box less the start twice; a stale label is shown as the start', () => {
	for ( const c of cases.valid ) {
		assert.equal( insetValid( c.axis, c.size, c.total ), c.valid, c.name );
		assert.equal( shownMode( c.axis, c.size, c.total ), c.shown, c.name );
	}
} );

test( 'an inset fills for the ratio lock, as 100% does', () => {
	for ( const c of cases.lockedSide ) {
		assert.equal( lockedSide( c.layout ), c.side, c.name );
	}
} );

test( 'a box written back keeps an inset only while it is symmetric', () => {
	for ( const c of cases.axisFrom ) {
		assert.deepEqual( plain( layoutFrom( c.layout, { ...c.box }, c.page ).h ), c.h, c.name );
	}
} );
