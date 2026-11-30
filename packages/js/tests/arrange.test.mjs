import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fromAttrs, toAttrs } from '../dist/index.js';

const plain = ( v ) => JSON.parse( JSON.stringify( v ) );

test( 'a group that is made free again (its arrange is undefined) is written free: no arrange, and no justify or align of a flow it no longer has', () => {
	const row = { type: 'group', x: 0, y: 0, w: 100, h: 50, arrange: 'row', justify: 'end', align: 'center', gap: 4 };
	assert.equal( toAttrs( row ).arrange.type, 'flex', 'a row says its arrange' );
	// What the editor leaves after the Group variation is chosen: the key is there with undefined, and the old justification and alignment are still in the element.
	const freed = { ...row, arrange: undefined };
	const attrs = plain( toAttrs( freed ) );
	assert.equal( attrs.arrange, undefined, 'no arrange: it is a free group' );
	assert.equal( attrs.justify, undefined );
	assert.equal( attrs.align, undefined );
	assert.equal( plain( fromAttrs( attrs, undefined, false, 'group' ) ).arrange, undefined, 'and it is read back free' );
	assert.equal( plain( toAttrs( { type: 'group', x: 0, y: 0, w: 10, h: 10, arrange: undefined } ) ).arrange, undefined, 'an arrange that says nothing says nothing' );
} );
