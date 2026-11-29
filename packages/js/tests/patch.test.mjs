import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyPatch } from '../dist/index.js';

const fixture = JSON.parse( readFileSync( new URL( '../../fixtures/patch.json', import.meta.url ), 'utf8' ) );

const find = ( elements, id ) => {
	for ( const element of elements ) {
		if ( element.id === id ) {
			return element;
		}
		const found = find( element.children ?? [], id );
		if ( found ) {
			return found;
		}
	}
	return null;
};

for ( const c of fixture.cases ) {
	test( `patch: ${ c.name } (the fixtures PHP reads too)`, () => {
		const design = structuredClone( fixture.design );
		const result = applyPatch( design, c.ops );
		if ( c.error ) {
			assert.equal( result.ok, false );
			assert.equal( result.error.op, c.error.op );
			assert.equal( result.error.code, c.error.code );
			assert.equal( 'design' in result, false, 'nothing is changed when an operation fails' );
			return;
		}
		assert.equal( result.ok, true );
		for ( const [ id, element ] of Object.entries( c.check ?? {} ) ) {
			assert.deepEqual( find( result.design.elements, id ), element, id );
		}
		if ( c.order ) {
			assert.deepEqual( result.design.elements.map( ( e ) => e.id ), c.order );
		}
		for ( const [ id, ids ] of Object.entries( c.children ?? {} ) ) {
			assert.deepEqual( find( result.design.elements, id ).children.map( ( e ) => e.id ), ids );
		}
		for ( const id of c.gone ?? [] ) {
			assert.equal( find( result.design.elements, id ), null, id );
		}
		assert.deepEqual( design, fixture.design, 'the design given is not changed' );
	} );
}
