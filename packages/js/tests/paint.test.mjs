import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paint } from '../dist/index.js';

const { cases } = JSON.parse( readFileSync( new URL( '../../fixtures/paint.json', import.meta.url ), 'utf8' ) );

test( 'a color alpha and an opacity are one number: an opaque color and the product (the fixtures PHP reads too)', () => {
	for ( const c of cases ) {
		assert.deepEqual( { ...paint( c.color, c.opacity ) }, c.paint, `${ c.color } at ${ c.opacity }` );
	}
} );
