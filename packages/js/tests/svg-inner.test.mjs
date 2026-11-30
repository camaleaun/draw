import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { elementsFromMarkup, elementsToMarkup } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/svg-inner.json', import.meta.url ), 'utf8' ) );

test( 'the paths of an svg are inner blocks with only d, fill and rule (the fixtures PHP reads too)', () => {
	for ( const c of cases.write ) {
		const markup = elementsToMarkup( [ c.element ] );
		for ( const child of c.children ) {
			assert.ok( markup.includes( child ), child );
		}
		assert.ok( ! /stroke/i.test( markup ), 'no stroke in the file' );
	}
} );

test( 'a path block with an attribute that is not d, fill or rule is read without it', () => {
	for ( const c of cases.read ) {
		const [ svg ] = elementsFromMarkup( c.markup );
		assert.deepEqual( svg.paths, c.paths );
	}
} );
