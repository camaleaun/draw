import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textLineBox, textAutoHeight, isAutoHeight, textAlignOf, resolve, placed, placeChildren } from '../dist/index.js';

const page = { w: 100, h: 100, safe: 0 };

test( 'a line box is the font size times the line height; a text is as tall as its lines', () => {
	assert.equal( textLineBox( undefined, undefined ), 24, '16 pt and 1.5 when none is said' );
	assert.equal( textLineBox( 20, 1.5 ), 30 );
	assert.equal( textLineBox( '4.4mm', '1.4' ), 17.461444, 'a size with a unit' );
	assert.equal( textAutoHeight( { type: 'text' } ), 24 );
	assert.equal( textAutoHeight( { type: 'text', size: 20, lh: 1.5 } ), 30 );
	assert.equal( textAutoHeight( { type: 'text', runs: [ { text: 'a\nb' } ] } ), 48, 'a line break in the runs' );
	assert.equal( textAutoHeight( { type: 'text', text: 'a\nb\nc' } ), 72, 'in a text written as text' );
	assert.equal( textAutoHeight( { type: 'text', runs: [ { field: 'name' }, { text: ' ' } ] } ), 24, 'a field is one line' );
	assert.equal( textAutoHeight( { type: 'text', runs: [ { text: 'a\nb' } ], fit: true } ), 24, 'shrink to fit is one line' );
} );

test( 'a text is Auto when it says no height: no h, or no size on the vertical axis of its layout', () => {
	assert.equal( isAutoHeight( { type: 'text' } ), true );
	assert.equal( isAutoHeight( { type: 'text', h: 20 } ), false );
	assert.equal( isAutoHeight( { type: 'text', layout: { h: { mode: 'start' }, v: { mode: 'center' }, ref: 'page' } } ), true );
	assert.equal( isAutoHeight( { type: 'text', layout: { h: { mode: 'start' }, v: { mode: 'start', size: '20pt' }, ref: 'page' } } ), false );
	assert.equal( isAutoHeight( { type: 'text', layout: { h: { mode: 'start' }, v: { mode: 'start', size: '100%' }, ref: 'page' } } ), false );
	assert.equal( isAutoHeight( { type: 'rect' } ), false, 'only a text' );
} );

test( 'an Auto text resolves to its own height', () => {
	assert.equal( resolve( { type: 'text', x: 1, y: 2, w: 50 }, page ).h, 24 );
	assert.equal( resolve( { type: 'text', x: 1, y: 2, w: 50, h: 20 }, page ).h, 20, 'a height is kept' );
	const layout = ( v ) => ( { h: { mode: 'start', start: '0pt', size: '50pt' }, v, ref: 'page' } );
	const centered = resolve( { type: 'text', layout: layout( { mode: 'center', start: '38pt' } ) }, page );
	assert.deepEqual( [ centered.y, centered.h ], [ 38, 24 ], 'its start; the mode is a label (centered by its own height is a start of (100 - 24) / 2)' );
	assert.equal( resolve( { type: 'text', layout: layout( { mode: 'start', start: '0pt', size: '20pt' } ) }, page ).h, 20 );
	assert.equal( resolve( { type: 'text', layout: layout( { mode: 'start', start: '0pt', size: '100%' } ) }, page ).h, 100, 'fill: 100%' );
	const bottom = resolve( { type: 'text', size: 20, lh: 1.5, layout: layout( { mode: 'end', start: '70pt' } ) }, page );
	assert.deepEqual( [ bottom.y, bottom.h ], [ 70, 30 ] );
} );

test( 'moving an Auto text keeps it Auto; any other height makes it a fixed one', () => {
	const layout = { h: { mode: 'start', start: '0pt', size: '50pt' }, v: { mode: 'start', start: '0pt' }, ref: 'page' };
	const moved = placed( { type: 'text', layout }, { x: 5, y: 10, w: 50, h: 24 }, page );
	assert.equal( moved.layout.v.size, undefined, 'still Auto' );
	assert.equal( moved.layout.v.start, '10px' );
	assert.equal( placed( { type: 'text', layout }, { x: 5, y: 10, w: 50, h: 30 }, page ).layout.v.size, '30px', 'fixed now' );
	assert.equal( placed( { type: 'text', x: 0, y: 0, w: 50 }, { x: 5, y: 10, w: 50, h: 24 }, page ).h, undefined, 'no layout: no h' );
	assert.equal( placed( { type: 'text', x: 0, y: 0, w: 50 }, { x: 5, y: 10, w: 50, h: 30 }, page ).h, 30 );
	assert.equal( placed( { type: 'text', x: 0, y: 0, w: 50, h: 20 }, { x: 5, y: 10, w: 50, h: 20 }, page ).h, 20, 'a fixed one stays' );
} );

test( 'in a stack an Auto text takes its own height', () => {
	const group = { w: 100, h: 100, arrange: 'stack', gap: 4 };
	const out = placeChildren( group, [ { type: 'text', w: 100 }, { type: 'text', w: 100 }, { type: 'text', w: 100, h: 10 } ] );
	assert.deepEqual( out.map( ( e ) => [ e.y, e.h ] ), [ [ 0, 24 ], [ 28, 24 ], [ 56, 10 ] ] );
} );

test( 'the alignment of a text is its own, else the page\'s, else left', () => {
	assert.equal( textAlignOf( {} ), 'left' );
	assert.equal( textAlignOf( {}, 'center' ), 'center' );
	assert.equal( textAlignOf( { align: 'right' }, 'center' ), 'right' );
	assert.equal( textAlignOf( { align: 'left' }, 'center' ), 'left', 'left said is left' );
	assert.equal( textAlignOf( {}, 'justify' ), 'left', 'what is not an alignment is left' );
} );
