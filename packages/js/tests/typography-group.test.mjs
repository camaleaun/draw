import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fromAttrs, inheritText, toAttrs } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/typography-group.json', import.meta.url ), 'utf8' ) );
const plain = ( v ) => JSON.parse( JSON.stringify( v ) );

test( 'a group says its typography and the alignment of its text in the core\'s attributes (the fixtures PHP reads too)', () => {
	for ( const c of cases.markup ) {
		const { type, ...attrs } = toAttrs( c.element );
		assert.deepEqual( plain( attrs ), plain( c.attrs ), c.name );
	}
} );

test( 'the typography of a group is read back as the model, the alignment of its text as textAlign (align stays the flow\'s)', () => {
	for ( const c of cases.markup ) {
		const back = plain( fromAttrs( c.attrs, undefined, false, 'group' ) );
		const want = plain( c.element );
		for ( const key of [ 'font', 'size', 'weight', 'color', 'lh', 'ls', 'upper', 'textAlign', 'arrange', 'justify', 'align' ] ) {
			assert.equal( back[ key ], want[ key ], `${ c.name }: ${ key }` );
		}
	}
} );

test( 'what is in a group inherits its typography: it fills what a child does not say, nested groups pass it on', () => {
	for ( const c of cases.inherit ) {
		assert.deepEqual( plain( inheritText( c.group, c.children ) ), c.resolved, c.name );
	}
} );
