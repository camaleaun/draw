import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fromAttrs, toAttrs, inContext, hiddenIn, placeChildren } from '../dist/index.js';

/** The attributes of the block, without its type (the block's name says it). */
const written = ( model ) => {
	const { type, ...attrs } = toAttrs( { type: 'rect', ...model } );
	return attrs;
};

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/visibility.json', import.meta.url ), 'utf8' ) );
const flat = ( list ) => list.flatMap( ( el ) => [ el, ...( el.children ? flat( el.children ) : [] ) ] );

test( 'a block hidden in the editor, in the published content or in both is read (the fixtures PHP reads too)', () => {
	for ( const c of cases.read ) {
		assert.deepEqual( fromAttrs( c.attrs, undefined, false, 'rect' ), c.model, JSON.stringify( c.attrs ) );
	}
} );

test( 'hidden is written as blockVisibility: false for both, and as { editor } or { published } for one', () => {
	for ( const c of cases.write ) {
		assert.deepEqual( written( c.model ), c.attrs, JSON.stringify( c.model ) );
	}
} );

test( 'a visibility written and read comes back the same', () => {
	for ( const hidden of [ true, { edit: true }, { view: true } ] ) {
		assert.deepEqual( fromAttrs( written( { hidden } ), undefined, false, 'rect' ), { hidden } );
	}
} );

test( 'inContext says, for a place, which elements are hidden (a boolean), groups included, and leaves the original alone', () => {
	for ( const c of cases.context ) {
		const before = JSON.stringify( c.elements );
		for ( const place of [ 'edit', 'view' ] ) {
			const out = inContext( c.elements, place );
			assert.deepEqual( flat( out ).filter( ( el ) => el.hidden === true ).map( ( el ) => el.id ), c[ place ], place );
			assert.ok( flat( out ).every( ( el ) => el.hidden === undefined || el.hidden === true ), 'only booleans' );
		}
		assert.equal( JSON.stringify( c.elements ), before, 'the original is not changed' );
	}
	assert.equal( hiddenIn( { hidden: { view: true } }, 'view' ), true );
	assert.equal( hiddenIn( { hidden: { view: true } }, 'edit' ), false );
	assert.equal( hiddenIn( { hidden: true }, 'edit' ), true );
	assert.equal( hiddenIn( {}, 'view' ), false );
} );

test( 'a flow leaves out of its way what is hidden everywhere, and places what is hidden in one place only (the host says the place first)', () => {
	const group = { arrange: 'row', w: 100, h: 20, gap: 0 };
	const kids = [ { id: 'a', type: 'rect', w: 10, h: 10 }, { id: 'b', type: 'rect', w: 10, h: 10, hidden: true }, { id: 'c', type: 'rect', w: 10, h: 10, hidden: { view: true } } ];
	const placed = placeChildren( group, kids );
	assert.equal( placed[ 0 ].x, 0 );
	assert.equal( placed[ 2 ].x, 10, 'c is placed next to a: b takes no room, and an object is no hiding until the place is said' );
	const inView = placeChildren( group, inContext( kids, 'view' ) );
	assert.equal( inView[ 2 ].x, undefined, 'hidden in the view: no room, not placed' );
} );
