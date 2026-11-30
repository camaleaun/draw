import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fromAttrs, toAttrs } from '../dist/index.js';

/** The attributes of the block, without its type (the block's name says it). */
const written = ( model ) => {
	const { type, ...attrs } = toAttrs( { type: 'rect', ...model } );
	return attrs;
};

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/lock.json', import.meta.url ), 'utf8' ) );

test( 'the lock of a block is read as locked { move, remove } (the fixtures PHP reads too)', () => {
	for ( const c of cases.read ) {
		assert.deepEqual( fromAttrs( c.attrs, undefined, false, 'rect' ), c.model, JSON.stringify( c.attrs ) );
	}
} );

test( 'locked is written as the core says it: lock { move, remove }, only what is true', () => {
	for ( const c of cases.write ) {
		assert.deepEqual( written( c.model ), c.attrs, JSON.stringify( c.model ) );
	}
} );

test( 'a lock written and read comes back the same', () => {
	for ( const locked of [ { move: true, remove: true }, { move: true }, { remove: true } ] ) {
		assert.deepEqual( fromAttrs( written( { locked } ), undefined, false, 'rect' ), { locked } );
	}
} );
