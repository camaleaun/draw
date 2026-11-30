import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toAttrs, fromAttrs } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/defaults.json', import.meta.url ), 'utf8' ) );
const plain = ( v ) => JSON.parse( JSON.stringify( v ) );

test( 'a text does not write what is the default: 16 pt, 1.5, weight 400 and the host\'s font (the fixtures PHP reads too)', () => {
	for ( const c of cases.write ) {
		const attrs = plain( toAttrs( c.element, {}, undefined, cases.fonts, cases.defaultFont ) );
		assert.deepEqual( attrs.style?.typography ?? null, c.typography, JSON.stringify( c.element ) );
		assert.equal( attrs.fontFamily ?? null, c.fontFamily, JSON.stringify( c.element ) );
	}
} );

test( 'an absent key stays absent when a block is read', () => {
	const back = plain( fromAttrs( { inline: { start: '0px', width: '100px' }, block: { start: '0px' } }, undefined, true, 'text', cases.fonts ) );
	for ( const key of [ 'size', 'lh', 'lineHeight', 'weight', 'font' ] ) {
		assert.equal( back[ key ], undefined, key );
	}
} );
