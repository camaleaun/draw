import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { radiusPt, fromAttrs, toAttrs } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/radius.json', import.meta.url ), 'utf8' ) );
const plain = ( v ) => JSON.parse( JSON.stringify( v ) );

test( 'a radius is a number, a percentage of the shorter side or a length in rem (16 px each); anything else is 0 (the fixtures PHP reads too)', () => {
	for ( const c of cases.points ) {
		assert.equal( radiusPt( c.value, c.w, c.h ), c.pt, JSON.stringify( c.value ) );
	}
} );

test( 'a radius in rem is read and written back as the file says it', () => {
	for ( const c of cases.markup ) {
		assert.deepEqual( plain( fromAttrs( c.attrs, undefined, false, 'rect' ).radius ), c.radius, c.name );
		assert.deepEqual( plain( toAttrs( { type: 'rect', x: 0, y: 0, w: 128, h: 164, radius: c.radius } ).style ), plain( c.attrs.style ), c.name );
	}
} );
