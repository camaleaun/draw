import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toAttrs, fromAttrs, resolve } from '../dist/index.js';

const cases = JSON.parse( readFileSync( new URL( '../../fixtures/viewbox.json', import.meta.url ), 'utf8' ) );

test( 'the viewBox is written with its origin, and with none when the origin is 0 (the fixtures PHP reads too)', () => {
	for ( const c of cases.write ) {
		assert.equal( toAttrs( c.element ).viewBox, c.viewBox, JSON.stringify( c.element ) );
		assert.equal( toAttrs( c.element ).vx, undefined, 'the origin is not an attribute of its own' );
	}
} );

test( 'the viewBox is read with its origin; a 0 origin is no key', () => {
	for ( const c of cases.read ) {
		const out = fromAttrs( { viewBox: c.viewBox }, undefined, false, 'svg' );
		assert.deepEqual( { vx: out.vx, vy: out.vy, vw: out.vw, vh: out.vh }, { vx: c.model.vx, vy: c.model.vy, vw: c.model.vw, vh: c.model.vh }, c.viewBox );
	}
} );

test( 'an svg with no viewBox and no size is 100 by 100; with no viewBox the size is its own', () => {
	const page = { w: 800, h: 600, safe: 0 };
	const layout = { h: { mode: 'start', start: '0px' }, v: { mode: 'start', start: '0px' }, ref: 'page' };
	const none = resolve( { type: 'svg', layout }, page );
	assert.equal( none.w, 100 );
	assert.equal( none.h, 100 );
	const sized = resolve( { type: 'svg', layout: { ...layout, h: { mode: 'start', start: '0px', size: '48px' } } }, page );
	assert.equal( sized.w, 48 );
	assert.ok( ! ( 'viewBox' in toAttrs( { type: 'svg', id: 's', w: 48, h: 30 } ) ) );
} );
