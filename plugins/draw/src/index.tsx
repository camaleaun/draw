/**
 * The editor of the Draw blocks. The frame shows the canvas (the shapes are its inner blocks, kept in the editor's store, so the List
 * View and the undo are the editor's own); each shape has the fields of its place and color in the sidebar.
 */
import { createElement, Fragment } from '@wordpress/element';
import { registerBlockType } from '@wordpress/blocks';
import { InnerBlocks, InspectorControls, useBlockProps, useInnerBlocksProps } from '@wordpress/block-editor';
import {
	BaseControl,
	ColorPalette,
	PanelBody,
	RangeControl,
	SelectControl,
	TextControl,
	__experimentalHStack as HStack,
	__experimentalNumberControl as NumberControl,
	__experimentalToggleGroupControl as ToggleGroupControl,
	__experimentalToggleGroupControlOption as ToggleGroupControlOption,
	__experimentalToolsPanel as ToolsPanel,
	__experimentalToolsPanelItem as ToolsPanelItem,
} from '@wordpress/components';
import { __ } from '@wordpress/i18n';
import { DrawCanvas } from '@camaleaun/draw-editor';
import { parseLen } from '@camaleaun/draw';

const SHAPES = [ 'draw/rect', 'draw/ellipse', 'draw/line', 'draw/path', 'draw/image', 'draw/text', 'draw/svg', 'draw/group' ];
const NUMBERS = [ 'inlineStart', 'blockStart', 'width', 'height' ];

function field( props: any, key: string, label: string ) {
	return (
		<TextControl
			key={ key }
			label={ label }
			value={ props.attributes[ key ] === undefined ? '' : String( props.attributes[ key ] ) }
			onChange={ ( value: string ) => props.setAttributes( { [ key ]: value === '' ? undefined : NUMBERS.includes( key ) ? Number( value ) : value } ) }
		/>
	);
}

registerBlockType( 'draw/frame', {
	edit: ( props: any ) => {
		const width = Math.max( 10, parseLen( props.attributes.width || '600px', 0 ) );
		const height = Math.max( 10, parseLen( props.attributes.height || '400px', 0 ) );
		// The shapes stay mounted (their sidebar fields work) but out of sight: the canvas is what draws them.
		const layers = useInnerBlocksProps( { style: { display: 'none' } }, { allowedBlocks: SHAPES, renderAppender: false } );
		return (
			<div { ...useBlockProps( { className: 'draw-frame draw-frame--editor' } ) }>
				<InspectorControls>
					<PanelBody title={ __( 'Frame', 'draw' ) }>
						{ field( props, 'width', __( 'Width (e.g. 600px)', 'draw' ) ) }
						{ field( props, 'height', __( 'Height (e.g. 400px)', 'draw' ) ) }
					</PanelBody>
				</InspectorControls>
				<DrawCanvas clientId={ props.clientId } width={ width } height={ height } colors={ props.attributes.colors || {} } />
				<div { ...layers } />
			</div>
		);
	},
	save: () => <InnerBlocks.Content />,
} as any );

/** A number field of a block attribute, with its unit (points). */
function number( props: any, key: string, label: string, min?: number ) {
	const value = props.attributes[ key ];
	return (
		<NumberControl
			key={ key }
			__next40pxDefaultSize
			label={ label }
			labelPosition="top"
			spinFactor={ 0.1 }
			step="any"
			min={ min }
			suffix={ <span style={ { paddingInline: 8 } }>pt</span> }
			value={ value === undefined ? '' : value }
			onChange={ ( next: string | undefined ) => props.setAttributes( { [ key ]: next === '' || next === undefined ? undefined : Number( next ) } ) }
		/>
	);
}

/**
 * The panels of a shape, as the certificate editor's (ADR 0068 there): Position and Dimensions start with their one line (Inline and Block, Width and Height), and
 * everything else is an item of the panel's menu, added when it is needed and taken away again. Typography and Border start empty.
 */
function Panels( { name, props }: { name: string; props: any } ) {
	const a = props.attributes;
	const clear = ( ...keys: string[] ) => props.setAttributes( Object.fromEntries( keys.map( ( key ) => [ key, undefined ] ) ) );
	const isText = name === 'draw/text';
	const hasFill = [ 'draw/rect', 'draw/ellipse', 'draw/path', 'draw/group' ].includes( name );
	const hasBorder = [ 'draw/rect', 'draw/ellipse', 'draw/path', 'draw/line', 'draw/group' ].includes( name );
	return (
		<Fragment>
			<ToolsPanel label={ __( 'Position', 'draw' ) } resetAll={ () => clear( 'inlineStart', 'blockStart' ) }>
				<ToolsPanelItem label={ __( 'Position', 'draw' ) } hasValue={ () => false } isShownByDefault>
					<HStack alignment="top">
						{ number( props, 'inlineStart', __( 'Inline', 'draw' ) ) }
						{ number( props, 'blockStart', __( 'Block', 'draw' ) ) }
					</HStack>
				</ToolsPanelItem>
			</ToolsPanel>
			<ToolsPanel label={ __( 'Dimensions', 'draw' ) } resetAll={ () => clear( 'rotation', 'opacity' ) }>
				<ToolsPanelItem label={ __( 'Size', 'draw' ) } hasValue={ () => false } isShownByDefault>
					<HStack alignment="top">
						{ number( props, 'width', __( 'Width', 'draw' ), 0 ) }
						{ number( props, 'height', __( 'Height', 'draw' ), 0 ) }
					</HStack>
				</ToolsPanelItem>
				<ToolsPanelItem label={ __( 'Rotation', 'draw' ) } hasValue={ () => !! a.rotation } onDeselect={ () => clear( 'rotation' ) }>
					<ToggleGroupControl __next40pxDefaultSize __nextHasNoMarginBottom isBlock label={ __( 'Rotation', 'draw' ) } value={ String( a.rotation || 0 ) } onChange={ ( v: any ) => props.setAttributes( { rotation: Number( v ) || undefined } ) }>
						{ [ '0', '90', '180', '270' ].map( ( d ) => (
							<ToggleGroupControlOption key={ d } value={ d } label={ `${ d }°` } />
						) ) }
					</ToggleGroupControl>
				</ToolsPanelItem>
				<ToolsPanelItem label={ __( 'Opacity', 'draw' ) } hasValue={ () => a.opacity !== undefined && a.opacity !== 1 } onDeselect={ () => clear( 'opacity' ) }>
					<RangeControl __next40pxDefaultSize __nextHasNoMarginBottom label={ __( 'Opacity', 'draw' ) } min={ 0 } max={ 100 } value={ Math.round( ( a.opacity ?? 1 ) * 100 ) } onChange={ ( v?: number ) => props.setAttributes( { opacity: ( v ?? 100 ) / 100 } ) } />
				</ToolsPanelItem>
			</ToolsPanel>
			{ isText && (
				<ToolsPanel label={ __( 'Typography', 'draw' ) } resetAll={ () => clear( 'size', 'weight', 'align', 'color' ) }>
					<ToolsPanelItem label={ __( 'Size', 'draw' ) } hasValue={ () => a.size !== undefined } onDeselect={ () => clear( 'size' ) }>
						{ number( props, 'size', __( 'Font size', 'draw' ), 1 ) }
					</ToolsPanelItem>
					<ToolsPanelItem label={ __( 'Appearance', 'draw' ) } hasValue={ () => a.weight !== undefined } onDeselect={ () => clear( 'weight' ) }>
						<SelectControl
							__next40pxDefaultSize
							__nextHasNoMarginBottom
							label={ __( 'Appearance', 'draw' ) }
							value={ String( a.weight || 400 ) }
							options={ [ { label: __( 'Regular', 'draw' ), value: '400' }, { label: __( 'Medium', 'draw' ), value: '500' }, { label: __( 'Semi Bold', 'draw' ), value: '600' }, { label: __( 'Bold', 'draw' ), value: '700' } ] }
							onChange={ ( v: string ) => props.setAttributes( { weight: Number( v ) } ) }
						/>
					</ToolsPanelItem>
					<ToolsPanelItem label={ __( 'Alignment', 'draw' ) } hasValue={ () => !! a.align } onDeselect={ () => clear( 'align' ) }>
						<ToggleGroupControl __next40pxDefaultSize __nextHasNoMarginBottom isBlock isDeselectable label={ __( 'Alignment', 'draw' ) } value={ a.align } onChange={ ( v: any ) => props.setAttributes( { align: v || undefined } ) }>
							{ [ 'left', 'center', 'right' ].map( ( v ) => (
								<ToggleGroupControlOption key={ v } value={ v } label={ v === 'left' ? __( 'Left', 'draw' ) : v === 'center' ? __( 'Center', 'draw' ) : __( 'Right', 'draw' ) } />
							) ) }
						</ToggleGroupControl>
					</ToolsPanelItem>
					<ToolsPanelItem label={ __( 'Color', 'draw' ) } hasValue={ () => !! a.color } onDeselect={ () => clear( 'color' ) }>
						<BaseControl label={ __( 'Color', 'draw' ) } __nextHasNoMarginBottom>
							<ColorPalette value={ a.color } onChange={ ( color?: string ) => props.setAttributes( { color } ) } />
						</BaseControl>
					</ToolsPanelItem>
				</ToolsPanel>
			) }
			{ hasFill && (
				<ToolsPanel label={ __( 'Color', 'draw' ) } resetAll={ () => clear( 'fill' ) }>
					<ToolsPanelItem label={ __( 'Fill', 'draw' ) } hasValue={ () => !! a.fill } onDeselect={ () => clear( 'fill' ) }>
						<BaseControl label={ __( 'Fill', 'draw' ) } __nextHasNoMarginBottom>
							<ColorPalette value={ a.fill } onChange={ ( fill?: string ) => props.setAttributes( { fill } ) } />
						</BaseControl>
					</ToolsPanelItem>
				</ToolsPanel>
			) }
			{ hasBorder && (
				<ToolsPanel label={ name === 'draw/line' ? __( 'Line', 'draw' ) : __( 'Border', 'draw' ) } resetAll={ () => clear( 'stroke', 'strokeWidth' ) }>
					<ToolsPanelItem label={ __( 'Stroke', 'draw' ) } hasValue={ () => !! a.stroke } onDeselect={ () => clear( 'stroke' ) }>
						<BaseControl label={ __( 'Stroke', 'draw' ) } __nextHasNoMarginBottom>
							<ColorPalette value={ a.stroke } onChange={ ( stroke?: string ) => props.setAttributes( { stroke } ) } />
						</BaseControl>
					</ToolsPanelItem>
					<ToolsPanelItem label={ __( 'Width', 'draw' ) } hasValue={ () => !! a.strokeWidth } onDeselect={ () => clear( 'strokeWidth' ) }>
						{ number( props, 'strokeWidth', __( 'Stroke width', 'draw' ), 0 ) }
					</ToolsPanelItem>
				</ToolsPanel>
			) }
		</Fragment>
	);
}

SHAPES.forEach( ( name ) => {
	registerBlockType( name, {
		edit: ( props: any ) => (
			<div { ...useBlockProps( { className: 'draw-shape' } ) }>
				<InspectorControls>
					<Panels name={ name } props={ props } />
				</InspectorControls>
				<strong>{ name.replace( 'draw/', '' ) }</strong>
				{ name === 'draw/svg' ? <InnerBlocks allowedBlocks={ [ 'draw/svg-path' ] } /> : null }
				{ name === 'draw/group' ? <InnerBlocks allowedBlocks={ SHAPES } /> : null }
			</div>
		),
		save: () => ( name === 'draw/svg' || name === 'draw/group' ? <InnerBlocks.Content /> : null ),
	} as any );
} );

registerBlockType( 'draw/svg-path', {
	edit: ( props: any ) => (
		<div { ...useBlockProps( { className: 'draw-path' } ) }>
			<TextControl label={ __( 'Path data (d)', 'draw' ) } value={ props.attributes.d || '' } onChange={ ( d: string ) => props.setAttributes( { d } ) } />
		</div>
	),
	save: () => null,
} as any );
