import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fromAttrs, toAttrs, pageSize } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/units.json', import.meta.url ), 'utf8' ) );

/** The attributes of the block, without its type (the block's name says it). */
const written = ( element ) => {
	const { type, ...attrs } = toAttrs( element );
	return attrs;
};

test( 'a file writes lengths in px, whatever unit the model had (the fixtures PHP reads too)', () => {
	for ( const c of cases.write ) {
		assert.deepEqual( written( c.element ), c.attrs, JSON.stringify( c.element ) );
	}
} );

test( 'the reader still accepts pt, px and a bare number', () => {
	for ( const c of cases.read ) {
		assert.deepEqual( fromAttrs( c.attrs, undefined, false, 'rect' ), c.model, JSON.stringify( c.attrs ) );
	}
} );

test( 'a page that is round in no unit is written in px', () => {
	assert.deepEqual( pageSize( 1920, 1080 ), [ '1920px', '1080px' ] );
	assert.deepEqual( pageSize( 841.89, 595.28 ).map( ( v ) => v.replace( /[\d.]+/, '' ) ), [ 'mm', 'mm' ], 'A4 stays in mm' );
} );
