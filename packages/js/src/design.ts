/**
 * A design (page, colors, palette, elements, back…) as blocks, and back. The same as the PHP package (Camaleaun\Draw\Design):
 * the root is `events-certificates/certificate`, the declaration sheet `events-certificates/certificate-back`, each element a block of
 * its type, each path of an SVG a `draw/svg-path` inner block. Every key of an element is an attribute of its block, with the names a block says
 * (width, height, viewBox, lineHeight, horizontal…: `names.ts`).
 *
 * A text is written as text (`text`: `Dear [name], *welcome*`; `runs.ts`) and read back as runs: the keys that are fields come as the `fields` option.
 *
 * That is the default, the native way of the blocks. A second argument (`Options`) changes it, the same for both directions: the block
 * of a type (`blocks`, over the defaults), the block that keeps the types that are not known (`fallback`), and whether the paths of an
 * SVG are inner blocks (`inner`, the default) or the `paths` attribute of one block (`attribute`).
 */
import { parse, serialize, type Block } from './markup';
import { fromAttrs, toAttrs, withIds } from './names';

export type Attrs = Record< string, unknown >;
export type Design = Attrs & { elements?: Attrs[]; back?: Attrs & { elements?: Attrs[] } };

export const ROOT = 'events-certificates/certificate';
export const BACK = 'events-certificates/certificate-back';
export const PATH = 'draw/svg-path';
export const FALLBACK = 'draw/element';

export const BLOCKS: Record< string, string > = {
	text: 'draw/text',
	rect: 'draw/rect',
	ellipse: 'draw/ellipse',
	path: 'draw/path',
	line: 'draw/line',
	image: 'draw/image',
	svg: 'draw/svg',
	group: 'draw/group',
	qr: 'events-certificates/certificate-qr',
	verification: 'events-certificates/certificate-verification',
};

export type Options = { fields?: string[]; fonts?: string[]; defaultFont?: string; blocks?: Record< string, string >; fallback?: string; paths?: 'inner' | 'attribute'; names?: Record< string, string > };
type Resolved = { fields?: string[]; fonts?: string[]; defaultFont?: string; blocks: Record< string, string >; fallback: string; paths: 'inner' | 'attribute'; names: Record< string, string > };

const resolve = ( options: Options = {} ): Resolved => ( {
	fields: Array.isArray( options.fields ) ? options.fields.map( String ) : undefined,
	fonts: Array.isArray( options.fonts ) ? options.fonts.map( String ) : undefined,
	defaultFont: typeof options.defaultFont === 'string' && options.defaultFont !== '' ? options.defaultFont : undefined,
	blocks: { ...BLOCKS, ...( options.blocks || {} ) },
	fallback: options.fallback || FALLBACK,
	paths: options.paths === 'attribute' ? 'attribute' : 'inner',
	names: options.names || {},
} );

const isObject = ( value: unknown ): value is Attrs => !! value && typeof value === 'object' && ! Array.isArray( value );

/** The attributes of a path block: only `d`, `fill` and `rule`, in that order (a stroke, or anything else, is not drawn and not written). */
const pathAttrs = ( path: Attrs ): Attrs => Object.fromEntries( [ 'd', 'fill', 'rule' ].filter( ( key ) => path[ key ] !== undefined && path[ key ] !== null ).map( ( key ) => [ key, path[ key ] ] ) );

function blocks( elements: unknown, o: Resolved ): Block[] {
	const out: Block[] = [];
	for ( const element of Array.isArray( elements ) ? elements : [] ) {
		if ( ! isObject( element ) ) {
			continue;
		}
		const { type, ...attrs } = toAttrs( element, o.names, o.fields, o.fonts, o.defaultFont );
		const kind = String( element.type ?? '' );
		// A block of its own for a type with a slot (`text:date-of-emission`): the slot is what the block says, so it is not written.
		const special = element.slot !== undefined && o.blocks[ `${ kind }:${ String( element.slot ) }` ] ? `${ kind }:${ String( element.slot ) }` : kind;
		if ( special !== kind ) {
			delete attrs.slot;
		}
		let children: Block[] = [];
		if ( kind === 'group' ) {
			// What is in a group is its inner blocks (blocks all the way down).
			delete attrs.children;
			children = blocks( element.children, o );
		}
		if ( kind === 'svg' && o.paths === 'inner' && Array.isArray( element.paths ) ) {
			delete attrs.paths;
			children = element.paths.map( ( path ) => ( { name: o.blocks[ 'svg-path' ] ?? PATH, attrs: pathAttrs( isObject( path ) ? path : {} ), children: [] } ) );
		}
		if ( ! o.blocks[ special ] ) {
			// A type this version does not know keeps its place as a generic block.
			out.push( { name: o.fallback, attrs: { type: kind, ...attrs }, children: [] } );
			continue;
		}
		out.push( { name: o.blocks[ special ], attrs, children } );
	}
	return out;
}

function element( block: Block, o: Resolved ): Attrs {
	if ( block.name === o.fallback ) {
		return fromAttrs( block.attrs, o.fields, false, String( block.attrs.type ?? '' ), o.fonts );
	}
	const key = Object.keys( o.blocks ).find( ( name ) => o.blocks[ name ] === block.name ) ?? '';
	const [ type, ...slot ] = key.split( ':' );
	const out: Attrs = { type, ...fromAttrs( block.attrs, o.fields, type === 'text', type, o.fonts ), ...( slot.length ? { slot: slot.join( ':' ) } : {} ) };
	if ( type === 'group' ) {
		out.children = block.children.map( ( child ) => element( child, o ) );
	}
	if ( type === 'svg' && o.paths === 'inner' && out.markup === undefined ) {
		out.paths = block.children.filter( ( child ) => child.name === ( o.blocks[ 'svg-path' ] ?? PATH ) ).map( ( child ) => pathAttrs( child.attrs ) );
	}
	return out;
}

/** A design as block markup. */
export function toMarkup( design: Design, options?: Options ): string {
	const o = resolve( options );
	const { elements, back, ...root } = design;
	const children = blocks( elements, o );
	if ( isObject( back ) ) {
		const { elements: backElements, ...rest } = back;
		children.push( { name: BACK, attrs: rest, children: blocks( backElements, o ) } );
	}
	return serialize( [ { name: ROOT, attrs: root, children } ] );
}

/** A design from block markup; null when it is not a certificate. */
export function fromMarkup( markup: string, options?: Options ): Design | null {
	const o = resolve( options );
	const parsed = parse( markup );
	if ( ! parsed || parsed.length !== 1 || parsed[ 0 ].name !== ROOT ) {
		return null;
	}
	const design: Design = { ...parsed[ 0 ].attrs };
	const elements: Attrs[] = [];
	for ( const child of parsed[ 0 ].children ) {
		if ( child.name === BACK ) {
			design.back = { ...child.attrs, elements: withIds( child.children.map( ( c ) => element( c, o ) ) ) };
			continue;
		}
		elements.push( element( child, o ) );
	}
	design.elements = withIds( elements );
	return design;
}

/** Some elements as block markup, with no root block (what a copy puts on the clipboard, as a block copied from the post editor is). */
export function elementsToMarkup( elements: Attrs[], options?: Options ): string {
	return serialize( blocks( elements, resolve( options ) ) );
}

/**
 * The elements of block markup, with an id each (made by position when the block says none): a whole certificate gives its front elements, a block that is not one of ours (or of the
 * options') is ignored. Null when the markup is not valid or has no element.
 */
export function elementsFromMarkup( markup: string, options?: Options ): Attrs[] | null {
	const o = resolve( options );
	const parsed = parse( markup );
	if ( ! parsed ) {
		return null;
	}
	const list = parsed.length === 1 && parsed[ 0 ].name === ROOT ? parsed[ 0 ].children.filter( ( block ) => block.name !== BACK ) : parsed;
	const known = [ ...Object.values( o.blocks ), o.fallback ];
	const ours = list.filter( ( block ) => known.includes( block.name ) );
	return ours.length ? withIds( ours.map( ( block ) => element( block, o ) ) ) : null;
}

/** Whether a text is block markup of a certificate. */
export const isMarkup = ( text: unknown ): boolean => typeof text === 'string' && new RegExp( `^\\s*<!--\\s+wp:${ ROOT.replace( '/', '\\/' ) }[\\s>/]` ).test( text );
