import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { flowBoxes, fromAttrs, toAttrs } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/spacing.json', import.meta.url ), 'utf8' ) );
const plain = ( v ) => JSON.parse( JSON.stringify( v ) );

test( 'the padding of a group is one length when its four sides are the same, or an object with the sides that are not 0 (the fixtures PHP reads too)', () => {
	for ( const c of cases.markup ) {
		const { type, ...attrs } = toAttrs( c.element );
		assert.deepEqual( plain( attrs ), plain( c.attrs ), c.name );
	}
} );

test( 'the padding is read back as the model: a number when the sides are the same, an object with the sides that are said', () => {
	for ( const c of cases.markup ) {
		const back = plain( fromAttrs( c.attrs, undefined, false, 'group' ) );
		const want = plain( c.model ?? c.element );
		assert.deepEqual( back.padding, want.padding, c.name );
	}
} );

test( 'a row, a stack and a grid place what is in them inside a padding of four sides', () => {
	for ( const c of cases.flow ) {
		assert.deepEqual( plain( flowBoxes( c.group, c.items ) ), c.boxes, c.name );
	}
} );
