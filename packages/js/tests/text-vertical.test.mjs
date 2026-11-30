import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toAttrs, fromAttrs, textVerticalOffset, verticalAlignOf } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/text-vertical.json', import.meta.url ), 'utf8' ) );

test( 'the vertical position of a text is an attribute of its own, next to its text alignment (the fixtures PHP reads too)', () => {
	for ( const c of cases.markup ) {
		const attrs = toAttrs( c.element );
		assert.equal( attrs.verticalAlign, undefined, 'it is not an attribute of its own' );
		assert.equal( attrs.style?.typography?.align?.vertical, c.verticalAlign, JSON.stringify( c.element ) );
		assert.equal( attrs.style?.typography?.align?.text, c.textAlign );
		const back = fromAttrs( attrs, undefined, false, 'text' );
		assert.equal( back.verticalAlign, c.verticalAlign );
		assert.equal( back.align, c.element.align );
	}
} );

test( 'only top, center and bottom are a vertical position; the offset of the content is the room left times 0, 0.5 or 1 and never goes up', () => {
	for ( const c of cases.offset ) {
		assert.equal( textVerticalOffset( c.element, c.h ), c.offset, JSON.stringify( c.element ) + ' in ' + c.h );
	}
	assert.equal( verticalAlignOf( { verticalAlign: 'middle' } ), 'top' );
	assert.equal( verticalAlignOf( { verticalAlign: 'bottom' } ), 'bottom' );
	assert.equal( verticalAlignOf( {} ), 'top' );
} );
