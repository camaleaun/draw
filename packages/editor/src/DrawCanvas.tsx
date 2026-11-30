/**
 * The canvas of a drawing, on the block editor's store: the shapes are the inner blocks of a frame, and what is done here is done to
 * their attributes (select, move, resize, nudge, delete, insert), so the editor's List View, Inspector and undo see the same drawing.
 */
import { createElement, useRef, useState } from '@wordpress/element';
import { useDispatch, useSelect } from '@wordpress/data';
import { store as blockEditorStore } from '@wordpress/block-editor';
import { createBlock } from '@wordpress/blocks';
import { Button, ButtonGroup } from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { resizeBox, snap, type Guide } from '@camaleaun/draw';
import { Shape, boxOf, type ShapeBlock } from './shapes';

const HANDLES = [ 'nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w' ];
const SNAP = 5;

type Drag = { kind: 'move' | 'resize'; id: string; handle?: string; startX: number; startY: number; origin: { x: number; y: number; w: number; h: number } } | null;

const SHAPES: Array< [ string, string, Record< string, unknown > ] > = [
	[ 'draw/rect', __( 'Rectangle', 'draw' ), { width: 120, height: 80, fill: '#dcdcde' } ],
	[ 'draw/ellipse', __( 'Ellipse', 'draw' ), { width: 100, height: 100, fill: '#dcdcde' } ],
	[ 'draw/text', __( 'Text', 'draw' ), { width: 160, height: 24, size: 18, runs: [ { text: __( 'Text', 'draw' ) } ] } ],
	[ 'draw/svg', __( 'SVG', 'draw' ), { width: 64, height: 64, viewBox: '0 0 24 24' } ],
];

/** The WordPress icon library's "info" icon, one path with no fill-rule (the winding does the hole): what a new SVG shows. */
const INFO_ICON = 'M5.5 12a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0ZM12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm.75 4v1.5h-1.5V8h1.5Zm0 8v-5h-1.5v5h1.5Z';

export function DrawCanvas( { clientId, width, height, colors = {} }: { clientId: string; width: number; height: number; colors?: Record< string, string > } ) {
	const { blocks, selected } = useSelect(
		( select: any ) => {
			const store = select( blockEditorStore );
			return { blocks: store.getBlocks( clientId ) as ShapeBlock[], selected: store.getSelectedBlockClientId() as string | null };
		},
		[ clientId ]
	) as { blocks: ShapeBlock[]; selected: string | null };
	const { updateBlockAttributes, selectBlock, removeBlocks, insertBlocks } = useDispatch( blockEditorStore );
	const svg = useRef< SVGSVGElement >( null );
	const [ drag, setDrag ] = useState< Drag >( null );
	const [ guides, setGuides ] = useState< Guide[] >( [] );

	const scale = () => ( svg.current ? svg.current.getBoundingClientRect().width / width : 1 );
	const shapes = blocks.filter( ( b ) => b.name !== 'draw/svg-path' );
	const current = shapes.find( ( b ) => b.clientId === selected );
	const others = ( id: string ) => shapes.filter( ( b ) => b.clientId !== id && b.attributes.width ).map( ( b ) => boxOf( b.attributes ) );

	const begin = ( event: React.PointerEvent, block: ShapeBlock, kind: 'move' | 'resize', handle?: string ) => {
		event.stopPropagation();
		( event.currentTarget as Element ).setPointerCapture?.( event.pointerId );
		selectBlock( block.clientId );
		setDrag( { kind, id: block.clientId, handle, startX: event.clientX, startY: event.clientY, origin: boxOf( block.attributes ) } );
	};
	const move = ( event: React.PointerEvent ) => {
		if ( ! drag ) {
			return;
		}
		const k = scale() || 1;
		const dx = ( event.clientX - drag.startX ) / k;
		const dy = ( event.clientY - drag.startY ) / k;
		let next = drag.origin;
		if ( drag.kind === 'move' ) {
			next = { ...drag.origin, x: drag.origin.x + dx, y: drag.origin.y + dy };
			const found = snap( next, { w: width, h: height, safe: 0 }, others( drag.id ), SNAP / k );
			next = { ...next, x: next.x + found.dx, y: next.y + found.dy };
			setGuides( found.guides );
		} else {
			next = resizeBox( drag.origin, drag.handle || 'se', dx, dy, event.shiftKey, event.altKey );
		}
		// Every move is an update of the same attributes of the same block, which the editor's history keeps as one step.
		updateBlockAttributes( drag.id, { inlineStart: round( next.x ), blockStart: round( next.y ), width: round( next.w ), height: round( next.h ) } );
	};
	const end = () => {
		setDrag( null );
		setGuides( [] );
	};
	const keys = ( event: React.KeyboardEvent ) => {
		if ( ! current ) {
			return;
		}
		const step = event.shiftKey ? 10 : 1;
		const a = current.attributes;
		const patch: Record< string, number > | null = { ArrowLeft: { inlineStart: ( a.inlineStart || 0 ) - step }, ArrowRight: { inlineStart: ( a.inlineStart || 0 ) + step }, ArrowUp: { blockStart: ( a.blockStart || 0 ) - step }, ArrowDown: { blockStart: ( a.blockStart || 0 ) + step } }[ event.key ] as never;
		if ( patch ) {
			event.preventDefault();
			updateBlockAttributes( current.clientId, patch );
		} else if ( event.key === 'Delete' || event.key === 'Backspace' ) {
			event.preventDefault();
			removeBlocks( current.clientId );
		}
	};
	// A new shape is put in the middle of the frame (x and y), whatever its size; an SVG comes with a path, so there is something to see.
	const add = ( name: string, attrs: Record< string, unknown > ) => {
		const w = Number( attrs.width ) || 0;
		const h = Number( attrs.height ) || 0;
		const place = { inlineStart: round( ( width - w ) / 2 ), blockStart: round( ( height - h ) / 2 ) };
		const inner = name === 'draw/svg' ? [ createBlock( 'draw/svg-path', { d: INFO_ICON } ) ] : [];
		insertBlocks( createBlock( name, { ...attrs, ...place }, inner ), undefined, clientId );
	};

	const cur = current ? boxOf( current.attributes ) : null;
	const hs = 6 / ( scale() || 1 );
	return (
		<div className="draw-canvas" onKeyDown={ keys } tabIndex={ 0 }>
			<ButtonGroup className="draw-canvas__tools">
				{ SHAPES.map( ( [ name, label, attrs ] ) => (
					<Button key={ name } variant="secondary" size="small" onClick={ () => add( name, attrs ) }>
						{ label }
					</Button>
				) ) }
			</ButtonGroup>
			<svg ref={ svg } className="draw-canvas__page" viewBox={ `0 0 ${ width } ${ height }` } onPointerMove={ move } onPointerUp={ end } onPointerCancel={ end } onPointerDown={ () => selectBlock( clientId ) } style={ { width: '100%', background: '#fff', touchAction: 'none' } }>
				{ shapes.map( ( block ) => (
					<g key={ block.clientId } onPointerDown={ ( event ) => begin( event, block, 'move' ) } style={ { cursor: 'move' } }>
						<Shape block={ block } colors={ colors } />
					</g>
				) ) }
				{ guides.map( ( g, i ) => ( g.kind === 'gap' ? null : g.axis === 'x' ? <line key={ i } x1={ g.at } x2={ g.at } y1={ 0 } y2={ height } stroke="#d63638" strokeWidth={ 1 / ( scale() || 1 ) } /> : <line key={ i } y1={ g.at } y2={ g.at } x1={ 0 } x2={ width } stroke="#d63638" strokeWidth={ 1 / ( scale() || 1 ) } /> ) ) }
				{ current && cur && cur.w > 0 && (
					<g>
						<rect x={ cur.x } y={ cur.y } width={ cur.w } height={ cur.h } fill="none" stroke="#3858e9" strokeWidth={ 1 / ( scale() || 1 ) } pointerEvents="none" />
						{ HANDLES.map( ( handle ) => {
							const hx = handle.includes( 'w' ) ? cur.x : handle.includes( 'e' ) ? cur.x + cur.w : cur.x + cur.w / 2;
							const hy = handle.includes( 'n' ) ? cur.y : handle.includes( 's' ) ? cur.y + cur.h : cur.y + cur.h / 2;
							return <rect key={ handle } x={ hx - hs / 2 } y={ hy - hs / 2 } width={ hs } height={ hs } fill="#fff" stroke="#3858e9" strokeWidth={ 1 / ( scale() || 1 ) } style={ { cursor: `${ handle }-resize` } } onPointerDown={ ( event ) => begin( event, current, 'resize', handle ) } />;
						} ) }
					</g>
				) }
			</svg>
		</div>
	);
}

const round = ( n: number ) => Math.round( n * 100 ) / 100;
