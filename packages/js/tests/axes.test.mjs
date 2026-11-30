import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toAttrs, fromAttrs } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/axes.json', import.meta.url ), 'utf8' ) );
const plain = ( v ) => JSON.parse( JSON.stringify( v ) );

test( 'a block says its position, size and anchor in `inline` and `block`; what is the default is not written (the fixtures PHP reads too)', () => {
	for ( const c of cases.pairs ) {
		assert.deepEqual( plain( toAttrs( c.element ) ), plain( c.attrs ), c.name );
	}
} );

test( 'the axes are read back as the model: a layout when there is an anchor, a box when there is none', () => {
	for ( const c of cases.pairs ) {
		const back = plain( fromAttrs( c.attrs, undefined, false, c.element.type ) );
		const want = plain( c.element );
		if ( want.layout ) {
			assert.equal( back.layout.ref, want.layout.ref ?? 'page', c.name );
			for ( const axis of [ 'h', 'v' ] ) {
				assert.equal( back.layout[ axis ].mode, want.layout[ axis ].mode, c.name + ' ' + axis );
				assert.equal( back.layout[ axis ].size, want.layout[ axis ].size, c.name + ' ' + axis + ' size' );
			}
		} else {
			assert.equal( back.layout, undefined, c.name );
			assert.deepEqual( [ back.x, back.y, back.w, back.h ], [ want.x, want.y, want.w, want.h ], c.name );
		}
	}
} );
