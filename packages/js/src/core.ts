/**
 * The attributes of an element as a core block says them: `style.typography` (fontSize, lineHeight, letterSpacing, fontWeight, align { text, vertical }, textTransform), `style.color` (text, background),
 * `style.border`, `style.spacing`, `fontFamily`, `lock: { move, remove }`, `metadata`, `anchor`, and every length with its unit (`"13px"`, `"0px"`). This reads them as the names the file used
 * before (`names.ts` takes it from there), so both forms are read with the same code; a key of the new form wins over the old one.
 *
 * The same as `Core` of the PHP package.
 */
import { UNITS } from './geometry';
import { DEFAULT_FONT_SIZE, DEFAULT_FONT_WEIGHT, DEFAULT_LINE_HEIGHT } from './typography';

type Attrs = Record< string, unknown >;

const isObject = ( value: unknown ): value is Attrs => !! value && typeof value === 'object' && ! Array.isArray( value );
const round8 = ( n: number ) => Math.round( n * 1e8 ) / 1e8;
const LENGTH = /^\s*(-?\d*\.?\d+)\s*(px|pt|mm|cm|in)?\s*$/i;

/** The kebab case core gives a name (`CertSans` is `cert-sans`): the slug of a font family. */
export const slug = ( name: string ): string => name.replace( /([a-z0-9])([A-Z])/g, '$1-$2' ).toLowerCase().replace( /[^a-z0-9]+/g, '-' ).replace( /^-+|-+$/g, '' );

/** A length in points: a number is points; a text is a length with its unit (px, pt, mm, cm, in; none is points). What is not a plain length (`50%`, `calc()`) is kept. */
export function lengthPt( value: unknown ): unknown {
	const m = typeof value === 'string' ? LENGTH.exec( value ) : null;
	return m ? round8( Number( m[ 1 ] ) * ( UNITS[ ( m[ 2 ] || 'pt' ).toLowerCase() ] || 1 ) ) : value;
}

/** A font size or a minimum: points as a number ("13pt", "13px", "13"), any other unit as the length it is ("4.4mm"). */
function sizeFrom( value: unknown ): unknown {
	const m = typeof value === 'string' ? LENGTH.exec( value ) : null;
	return m && ( ! m[ 2 ] || [ 'pt', 'px' ].includes( m[ 2 ].toLowerCase() ) ) ? Number( m[ 1 ] ) : value;
}

/** A number written as text ("1.4", "400") as the number. */
const numeric = ( value: unknown ): unknown => ( typeof value === 'string' && /^\s*-?\d*\.?\d+\s*$/.test( value ) ? Number( value ) : value );

/** The letter spacing: points as a number ("2pt"), a percentage or em as written. */
const spacingFrom = ( value: unknown ): unknown => sizeFrom( value );

/**
 * The padding of a group: one length for the four sides, or an object with the sides that are said (as the core's `style.spacing.padding`), as the model keeps it:
 * a number when the four sides are the same, an object with the sides that are said otherwise.
 */
function paddingFrom( value: unknown ): unknown {
	if ( ! isObject( value ) ) {
		return lengthPt( value );
	}
	const sides = Object.fromEntries( [ 'top', 'right', 'bottom', 'left' ].filter( ( side ) => value[ side ] !== undefined ).map( ( side ) => [ side, lengthPt( value[ side ] ) ] ) );
	const all = [ 'top', 'right', 'bottom', 'left' ].map( ( side ) => sides[ side ] );
	return all.every( ( n ) => n !== undefined && n === all[ 0 ] ) ? all[ 0 ] : sides;
}

/** The padding as the file says it: one length when the four sides are the same, the sides that are not 0 otherwise. */
function paddingTo( value: unknown ): unknown {
	if ( ! isObject( value ) ) {
		return pt( value );
	}
	const sides = [ 'top', 'right', 'bottom', 'left' ].map( ( side ) => ( typeof value[ side ] === 'number' ? ( value[ side ] as number ) : 0 ) );
	if ( sides.every( ( n ) => n === sides[ 0 ] ) ) {
		return pt( sides[ 0 ] );
	}
	return Object.fromEntries( [ 'top', 'right', 'bottom', 'left' ].map( ( side, i ) => [ side, sides[ i ] ] ).filter( ( [ , n ] ) => n !== 0 ).map( ( [ side, n ] ) => [ side, pt( n ) ] ) );
}

/** The radius of a border: one length for all corners, or an object by corner, as the list of four the model keeps. */
function radiusFrom( value: unknown ): unknown {
	if ( isObject( value ) ) {
		return [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ].map( ( corner ) => lengthPt( value[ corner ] ?? 0 ) );
	}
	return typeof value === 'string' || typeof value === 'number' ? [ 0, 1, 2, 3 ].map( () => lengthPt( value ) ) : value;
}

const HORIZONTAL: Record< string, string > = { left: 'start', center: 'center', right: 'end', 'space-between': 'between' };
const VERTICAL: Record< string, string > = { top: 'start', center: 'center', bottom: 'end', 'space-between': 'between' };

/** A core layout object (`{ type: 'flex', orientation, justifyContent, verticalAlignment }`, `{ type: 'grid', columnCount }`) as what the model keeps: arrange, justify, align, columns. */
function arrangeFrom( layout: Attrs ): Attrs {
	const out: Attrs = {};
	{
		const grid = layout.type === 'grid';
		const vertical = layout.orientation === 'vertical';
		out.arrange = grid ? 'grid' : vertical ? 'stack' : 'row';
		if ( grid && layout.columnCount !== undefined ) {
			out.columns = layout.columnCount;
		}
		const across = layout.justifyContent !== undefined ? HORIZONTAL[ String( layout.justifyContent ) ] ?? layout.justifyContent : undefined;
		const along = layout.verticalAlignment !== undefined ? VERTICAL[ String( layout.verticalAlignment ) ] ?? layout.verticalAlignment : undefined;
		// The main axis of a row is horizontal and of a stack vertical: `justify` is the main one, `align` the other.
		const [ justify, align ] = vertical && ! grid ? [ along, across ] : [ across, along ];
		if ( justify !== undefined ) {
			out.justify = justify;
		}
		if ( align !== undefined ) {
			out.align = align;
		}
	}
	return out;
}

/** The typography and color of a part of the verification (`code`, `hint`), as the model keeps them. */
function partFrom( value: unknown ): unknown {
	if ( ! isObject( value ) || ( ! isObject( value.typography ) && ! isObject( value.color ) ) ) {
		return value;
	}
	const typography = isObject( value.typography ) ? value.typography : {};
	const out: Attrs = {};
	if ( typography.fontSize !== undefined ) {
		out.size = sizeFrom( typography.fontSize );
	}
	if ( typography.fontWeight !== undefined ) {
		out.weight = numeric( typography.fontWeight );
	}
	if ( isObject( value.color ) && value.color.text !== undefined ) {
		out.color = value.color.text;
	}
	if ( typography.lineHeight !== undefined ) {
		out.lineHeight = numeric( typography.lineHeight );
	}
	return out;
}

/** The family the file says for a font: the slug of a font the host has gives its name; any other value is the name as written. */
function familyFrom( value: unknown, fonts?: string[] ): unknown {
	return typeof value === 'string' && fonts ? fonts.find( ( name ) => slug( name ) === value ) ?? value : value;
}

/** The names a block gives a position and the two ends of a line: `inlineStart`, `blockStart`, `inline1`, `block1`, `inline2`, `block2` (the model keeps x, y, x1, y1, x2, y2). */
const LINE_NAMES: Record< string, string > = { x: 'inlineStart', y: 'blockStart', x1: 'inline1', y1: 'block1', x2: 'inline2', y2: 'block2' };
const FILE_NAMES: Record< string, string > = Object.fromEntries( Object.entries( LINE_NAMES ).map( ( [ model, file ] ) => [ file, model ] ) );

const ZERO = /^\s*0*\.?0*\s*(px|pt|mm|cm|in|%)?\s*$/i;
/** A distance that is nothing: not said, 0, or `0px`. */
const isZero = ( value: unknown ): boolean => value === undefined || value === 0 || ( typeof value === 'string' && ZERO.test( value ) && /\d|^\s*$/.test( value ) );
const isLength = ( value: unknown ): boolean => typeof value === 'number' || ( typeof value === 'string' && LENGTH.test( value ) );

/**
 * The position, the size and the anchor of a block read from the two objects it says them in, `inline` and `block` (and `reference`), as the keys of the form `fromCore` reads below:
 * `inlineStart`, `blockStart`, `width`, `height` and a `layout` of `horizontal`, `vertical` and `reference`. A block has a layout when it says an anchor (`mode`, `modeStart`, `modeEnd`),
 * a reference, or a size that is not a plain length (`100%`); else it is a box (start and size).
 */
function axesFrom( attrs: Attrs ): Attrs {
	if ( ! isObject( attrs.inline ) && ! isObject( attrs.block ) && attrs.reference === undefined ) {
		return attrs;
	}
	const { inline, block, reference, ...rest } = attrs;
	const axes = [ [ isObject( inline ) ? inline : {}, 'inlineStart', 'width', 'horizontal' ], [ isObject( block ) ? block : {}, 'blockStart', 'height', 'vertical' ] ] as const;
	const out: Attrs = { ...rest };
	// An anchor: the file says a `mode` (a label of how a tool shows the offset), a reference, or a size that is not a plain length (`100%`).
	const anchored = reference !== undefined || axes.some( ( [ axis, , size ] ) => axis.mode !== undefined || ( axis[ size ] !== undefined && ! isLength( axis[ size ] ) ) );
	const layout: Attrs = {};
	for ( const [ axis, start, size, name ] of axes ) {
		// A box says its start; an anchor says it in its layout.
		if ( ! anchored && axis.start !== undefined ) {
			out[ start ] = axis.start;
		}
		// A box says its size; an anchor says it in its layout (`size`), and the box it comes to is worked out, not kept.
		if ( ! anchored && axis[ size ] !== undefined && isLength( axis[ size ] ) ) {
			out[ size ] = axis[ size ];
		}
		if ( anchored ) {
			const one: Attrs = { mode: typeof axis.mode === 'string' && [ 'center', 'end', 'inset' ].includes( axis.mode ) ? axis.mode : 'start', start: axis.start ?? '0px' };
			if ( axis[ size ] !== undefined ) {
				one.size = axis[ size ];
			}
			layout[ name ] = one;
		}
	}
	if ( anchored ) {
		layout.reference = typeof reference === 'string' ? reference : 'page';
		out.layout = layout;
	}
	return out;
}

/** The attributes of a block read as the names the file used before; what is not in the new form passes through. */
export function fromCore( blockAttrs: Attrs, type: string, fonts?: string[] ): Attrs {
	const attrs = axesFrom( blockAttrs );
	// The position is written `inlineStart` and `blockStart` (the logical names, which follow the writing direction); a plain `x` or `y` is no position.
	const out: Attrs = Object.fromEntries(
		Object.entries( attrs )
			.filter( ( [ key ] ) => key !== 'x' && key !== 'y' )
			.map( ( [ key, value ] ) => [ FILE_NAMES[ key ] ?? key, value ] )
	);
	const set = ( key: string, value: unknown ) => {
		if ( value !== undefined ) {
			out[ key ] = value;
		}
	};
	const style = isObject( out.style ) ? out.style : {};
	delete out.style;
	const typography = isObject( style.typography ) ? style.typography : {};
	const color = isObject( style.color ) ? style.color : {};
	const border = isObject( style.border ) ? style.border : {};
	const spacing = isObject( style.spacing ) ? style.spacing : {};
	const dimensions = isObject( style.dimensions ) ? style.dimensions : {};

	// An image's `id` is its attachment (a number); the id of the element is its `anchor`.
	if ( type === 'image' && typeof out.id === 'number' ) {
		out.attachment = out.id;
		delete out.id;
	}

	// What every element has.
	if ( isObject( out.lock ) ) {
		const lock = out.lock;
		delete out.lock;
		// The lock is `lock { move, remove }`; the model keeps `locked { move?, remove? }`, with only what is true (nothing when neither).
		if ( lock.move || lock.remove ) {
			out.locked = { ...( lock.move ? { move: true } : {} ), ...( lock.remove ? { remove: true } : {} ) };
		}
	}
	if ( dimensions.aspectRatio !== undefined ) {
		set( 'lock', numeric( dimensions.aspectRatio ) );
	}
	if ( isObject( out.metadata ) ) {
		const metadata = out.metadata;
		delete out.metadata;
		set( 'name', metadata.name );
		// false: hidden in both; { editor: false } and / or { published: false }: hidden in that place (both: hidden in both).
		const visibility = metadata.blockVisibility;
		if ( visibility === false ) {
			out.hidden = true;
		} else if ( isObject( visibility ) ) {
			const edit = visibility.editor === false;
			const view = visibility.published === false;
			if ( edit && view ) {
				out.hidden = true;
			} else if ( edit || view ) {
				out.hidden = edit ? { edit: true } : { view: true };
			}
		}
	}
	if ( out.anchor !== undefined ) {
		set( 'id', out.anchor );
		delete out.anchor;
	}
	for ( const key of [ 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'qr' ] ) {
		if ( out[ key ] !== undefined ) {
			out[ key ] = lengthPt( out[ key ] );
		}
	}
	if ( isObject( out.layout ) && out.layout.reference !== undefined ) {
		const { reference, ...rest } = out.layout;
		out.layout = { ...rest, ref: reference };
	}

	// A text.
	if ( Array.isArray( out.textVariants ) ) {
		const variants: Attrs = {};
		for ( const group of out.textVariants ) {
			Object.assign( variants, isObject( group ) ? group : {} );
		}
		delete out.textVariants;
		out.variants = variants;
	}
	if ( out.fontFamily !== undefined ) {
		out.font = familyFrom( out.fontFamily, fonts );
		delete out.fontFamily;
	}
	set( 'weight', numeric( typography.fontWeight ) );
	set( 'size', sizeFrom( typography.fontSize ) );
	set( 'lineHeight', numeric( typography.lineHeight ) );
	set( 'letterSpacing', spacingFrom( typography.letterSpacing ) );
	// The text's alignment: `style.typography.align { text, vertical }` (docs/decisions/0012).
	const alignment: Attrs = isObject( typography.align ) ? typography.align : {};
	if ( type === 'group' ) {
		// A group's `align` is the flow's: the alignment of the text its texts inherit is `textAlign`.
		set( 'textAlign', alignment.text );
	} else {
		set( 'align', alignment.text );
		set( 'verticalAlign', alignment.vertical );
	}
	if ( typography.textTransform === 'uppercase' ) {
		out.upper = true;
	}
	set( 'color', color.text );
	if ( out.fitText !== undefined ) {
		set( 'fit', out.fitText );
		delete out.fitText;
	}
	if ( out.minFontSize !== undefined ) {
		out.min = sizeFrom( out.minFontSize );
		delete out.minFontSize;
	}

	// A shape, a line.
	set( 'fill', color.background );
	set( 'stroke', border.color );
	if ( border.width !== undefined ) {
		out.strokeWidth = lengthPt( border.width );
	}
	set( 'dash', border.style );
	if ( border.radius !== undefined ) {
		out.radius = radiusFrom( border.radius );
	}

	// A group and the verification.
	if ( isObject( out.arrange ) ) {
		const layout = out.arrange;
		delete out.arrange;
		Object.assign( out, arrangeFrom( layout ) );
	}
	if ( type === 'verification' && isObject( typography.align ) && typography.align.text !== undefined ) {
		out.align = typography.align.text;
	}
	if ( spacing.blockGap !== undefined ) {
		out.gap = lengthPt( spacing.blockGap );
	}
	if ( spacing.padding !== undefined ) {
		out.padding = paddingFrom( spacing.padding );
	}
	for ( const key of [ 'code', 'hint' ] ) {
		if ( out[ key ] !== undefined ) {
			out[ key ] = partFrom( out[ key ] );
		}
	}

	// An image.
	if ( type === 'image' ) {
		if ( out.url !== undefined ) {
			out.src = out.url;
			delete out.url;
		}
		if ( out.scale !== undefined ) {
			out.fit = out.scale;
			delete out.scale;
		}
		if ( out.aspectRatio !== undefined ) {
			out.ratio = out.aspectRatio;
			delete out.aspectRatio;
		}
	}
	return out;
}


// ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
// Writing: the element as the attributes of a core block, the way `fromCore` reads them.

/** A line height as a core block says it: a number is the multiplier of the font size ("1.4"), and so is a length in `lh` (`1.4lh`: the unit is left out); any other unit stays. */
const lineHeightTo = ( value: unknown ): unknown => {
	if ( typeof value === 'number' ) {
		return String( round8( value ) );
	}
	const m = typeof value === 'string' ? /^\s*(-?\d*\.?\d+)\s*lh\s*$/i.exec( value ) : null;
	return m ? String( round8( Number( m[ 1 ] ) ) ) : value;
};

const NUMBER_WITH_UNIT = /^(\s*-?\d*\.?\d+(?:e[+-]?\d+)?)\s*(px|pt|mm|cm|in|%|em)\s*$/i;

/** A length written as text with its number rounded to eight decimals (`9.280000000000001pt` is `9.28pt`, `2.8e-14pt` is `0pt`); any other text is as it is. */
const roundLength = ( value: unknown ): unknown => {
	const m = typeof value === 'string' ? NUMBER_WITH_UNIT.exec( value ) : null;
	if ( m ) {
		// A file writes px (a pixel is a point here): a length written in pt is the same number in px.
		const unit = m[ 2 ].toLowerCase();
		return `${ round8( Number( m[ 1 ] ) ) }${ unit === 'pt' ? 'px' : unit }`;
	}
	return typeof value === 'string' && /^\s*calc\(/i.test( value ) ? value.replace( /(\d)pt\b/gi, '$1px' ) : value;
};

/** A number of points as a length with its unit ("13px": a pixel is a point), rounded to eight decimals; a length written as text is rounded as well (pt becomes px); what is not a length is as it is. */
const pt = ( value: unknown ): unknown => ( typeof value === 'number' ? `${ round8( value ) }px` : roundLength( value ) );

/** The lengths of an axis of a layout (`start`, `end`, `size`), rounded. */
const roundLayout = ( value: unknown ): unknown => {
	if ( ! isObject( value ) ) {
		return value;
	}
	return Object.fromEntries( Object.entries( value ).map( ( [ k, v ] ) => [ k, isObject( v ) ? Object.fromEntries( Object.entries( v ).map( ( [ axis, item ] ) => [ axis, [ 'start', 'end', 'size' ].includes( axis ) ? roundLength( item ) : item ] ) ) : v ] ) );
};

const WRITE_HORIZONTAL: Record< string, string > = { start: 'left', center: 'center', end: 'right', between: 'space-between' };
const WRITE_VERTICAL: Record< string, string > = { start: 'top', center: 'center', end: 'bottom', between: 'space-between' };

/** `arrange`, `justify`, `align` and `columns` of a group as a core layout object. */
function arrangeTo( arrange: unknown, justify: unknown, align: unknown, columns: unknown ): Attrs {
	const out: Attrs = { type: arrange === 'grid' ? 'grid' : 'flex' };
	const vertical = arrange === 'stack';
	if ( arrange === 'row' || vertical ) {
		out.orientation = vertical ? 'vertical' : 'horizontal';
	}
	if ( arrange === 'grid' && columns !== undefined ) {
		out.columnCount = columns;
	}
	// The main axis of a row is horizontal and of a stack vertical.
	const [ across, along ] = vertical ? [ align, justify ] : [ justify, align ];
	if ( across !== undefined ) {
		out.justifyContent = WRITE_HORIZONTAL[ String( across ) ] ?? across;
	}
	if ( along !== undefined ) {
		out.verticalAlignment = WRITE_VERTICAL[ String( along ) ] ?? along;
	}
	return out;
}

/** The typography and color of a part of the verification (`code`, `hint`) as a core block says them. */
function partTo( value: unknown ): unknown {
	if ( ! isObject( value ) ) {
		return value;
	}
	const typography: Attrs = {};
	const out: Attrs = {};
	for ( const [ key, item ] of Object.entries( value ) ) {
		if ( key === 'size' ) {
			typography.fontSize = pt( item );
		} else if ( key === 'weight' ) {
			typography.fontWeight = String( item );
		} else if ( key === 'lineHeight' ) {
			typography.lineHeight = lineHeightTo( item );
		} else if ( key === 'color' ) {
			out.color = { text: item };
		} else {
			out[ key ] = item;
		}
	}
	return { ...( Object.keys( typography ).length ? { typography } : {} ), ...out };
}

/** The attributes of an element (with the names a block says in full: `width`, `lineHeight`, `text`…) as the attributes of a core block; what has no core name is as it is. */
export function toCore( attrs: Attrs, type: string, fonts?: string[], defaultFont?: string ): Attrs {
	const out: Attrs = {};
	const typography: Attrs = {};
	const color: Attrs = {};
	const border: Attrs = {};
	const spacing: Attrs = {};
	const dimensions: Attrs = {};
	const metadata: Attrs = {};
	const group = type === 'group';
	for ( const [ key, value ] of Object.entries( attrs ) ) {
		if ( key === 'id' ) {
			out.anchor = value;
		} else if ( key === 'attachment' ) {
			out.id = value;
		} else if ( key === 'locked' ) {
			// A boolean is no lock: only `{ move?, remove? }` is written (nothing wrote the boolean before 0.71).
			if ( isObject( value ) && ( value.move || value.remove ) ) {
				out.lock = { ...( value.move ? { move: true } : {} ), ...( value.remove ? { remove: true } : {} ) };
			}
		} else if ( key === 'lock' ) {
			dimensions.aspectRatio = typeof value === 'number' ? String( round8( value ) ) : String( value );
		} else if ( key === 'name' ) {
			metadata.name = value;
		} else if ( key === 'hidden' ) {
			const edit = isObject( value ) && !! value.edit;
			const view = isObject( value ) && !! value.view;
			if ( value === true || ( edit && view ) ) {
				metadata.blockVisibility = false;
			} else if ( edit || view ) {
				metadata.blockVisibility = edit ? { editor: false } : { published: false };
			} else if ( value && ! isObject( value ) ) {
				metadata.blockVisibility = false;
			}
		} else if ( [ 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'qr', 'minFontSize' ].includes( key ) ) {
			out[ LINE_NAMES[ key ] ?? key ] = pt( value );
		} else if ( key === 'min' ) {
			out.minFontSize = pt( value );
		} else if ( key === 'layout' && isObject( value ) ) {
			out.layout = Object.fromEntries( Object.entries( roundLayout( value ) as Attrs ).map( ( [ k, v ] ) => [ k === 'ref' ? 'reference' : k, v ] ) );
		} else if ( key === 'variants' && isObject( value ) ) {
			out.textVariants = [ value ];
		} else if ( key === 'font' ) {
			// The font the host says is its default is not written (decision 0010).
			if ( value !== '' && ( value !== defaultFont || defaultFont === undefined ) ) {
				out.fontFamily = typeof value === 'string' && fonts?.includes( value ) ? slug( value ) : value;
			}
		} else if ( key === 'weight' ) {
			if ( Number( value ) !== DEFAULT_FONT_WEIGHT ) {
				typography.fontWeight = String( value );
			}
		} else if ( key === 'size' ) {
			// A size of 16 pt is the default: not written.
			if ( lengthPt( value ) !== DEFAULT_FONT_SIZE ) {
				typography.fontSize = pt( value );
			}
		} else if ( key === 'lineHeight' ) {
			if ( lineHeightTo( value ) !== String( DEFAULT_LINE_HEIGHT ) ) {
				typography.lineHeight = lineHeightTo( value );
			}
		} else if ( key === 'letterSpacing' ) {
			typography.letterSpacing = pt( value );
		} else if ( key === 'align' && ! group ) {
			typography.align = { text: value, ...( isObject( typography.align ) && typography.align.vertical !== undefined ? { vertical: typography.align.vertical } : {} ) };
		} else if ( key === 'verticalAlign' && ! group ) {
			// The vertical position of the content of a text with a height; top is the default: not written.
			if ( value === 'center' || value === 'bottom' ) {
				typography.align = { ...( isObject( typography.align ) && typography.align.text !== undefined ? { text: typography.align.text } : {} ), vertical: value };
			}
		} else if ( key === 'textAlign' && group ) {
			typography.align = { text: value };
		} else if ( key === 'upper' ) {
			if ( value ) {
				typography.textTransform = 'uppercase';
			}
		} else if ( key === 'color' ) {
			color.text = value;
		} else if ( key === 'fit' && type !== 'image' ) {
			out.fitText = value;
		} else if ( key === 'fill' ) {
			color.background = value;
		} else if ( key === 'stroke' ) {
			border.color = value;
		} else if ( key === 'strokeWidth' ) {
			border.width = pt( value );
		} else if ( key === 'dash' ) {
			border.style = value;
		} else if ( ( key === 'opacity' && Number( value ) === 1 ) || ( key === 'rotation' && Number( value ) === 0 ) || ( key === 'radius' && Array.isArray( value ) && value.length === 4 && value.every( ( corner ) => Number.parseFloat( String( corner ) ) === 0 ) ) ) {
			// What is the default (opaque, not turned, square corners) is not written.
			continue;
		} else if ( key === 'radius' && Array.isArray( value ) && value.length === 4 ) {
			border.radius = value.every( ( corner ) => corner === value[ 0 ] ) ? pt( value[ 0 ] ) : Object.fromEntries( [ 'topLeft', 'topRight', 'bottomRight', 'bottomLeft' ].map( ( name, i ) => [ name, pt( value[ i ] ) ] ) );
		} else if ( key === 'arrange' && group ) {
			// A group made free again keeps the key with nothing in it: it says no arrange.
			if ( value !== undefined ) {
				out.arrange = arrangeTo( value, attrs.justify, attrs.align, attrs.columns );
			}
		} else if ( ( key === 'justify' || key === 'columns' || key === 'align' ) && group ) {
			// What a row, a stack or a grid has (a free group has none: what it kept of its flow is not written).
			continue;
		} else if ( key === 'gap' ) {
			spacing.blockGap = pt( value );
		} else if ( key === 'padding' ) {
			spacing.padding = paddingTo( value );
		} else if ( key === 'src' && type === 'image' ) {
			out.url = value;
		} else if ( key === 'ratio' && type === 'image' ) {
			out.aspectRatio = value;
		} else if ( key === 'fit' ) {
			out.scale = value;
		} else if ( ( key === 'code' || key === 'hint' ) ) {
			out[ key ] = partTo( value );
		} else {
			out[ key ] = value;
		}
	}
	const style: Attrs = {};
	for ( const [ name, part ] of [ [ 'typography', typography ], [ 'color', color ], [ 'border', border ], [ 'spacing', spacing ], [ 'dimensions', dimensions ] ] as const ) {
		if ( Object.keys( part ).length ) {
			style[ name ] = part;
		}
	}
	return {
		...axesTo( out ),
		...( Object.keys( metadata ).length ? { metadata } : {} ),
		...( Object.keys( style ).length ? { style } : {} ),
	};
}

/**
 * The position, the size and the anchor of a block as the two objects that say them: `inline` (start, width, mode) and `block` (start, height, mode), and `reference`
 * at the top; what is the default (`mode` start, `start` 0px, `reference` page) is not written. `start` is always the start edge; the `mode` is only a label. The size of an anchor is the width (the height): it wins over a box's.
 */
function axesTo( out: Attrs ): Attrs {
	const { inlineStart, blockStart, width, height, layout, ...rest } = out;
	const anchor = isObject( layout ) ? layout : null;
	// What the file says of an axis: `start` (the start edge), the size and, only when it is not the start, the `mode` (a label). An anchor says them in its layout; a box in its x, y, w and h.
	const axisOf = ( start: unknown, size: unknown, from: unknown ): { axis: Attrs; size: unknown } => {
		const axis: Attrs = {};
		const at = isObject( from ) ? from : {};
		if ( typeof at.mode === 'string' && at.mode !== 'start' ) {
			axis.mode = at.mode;
		}
		// A box says its start (also 0px); an anchor does not say a start of nothing.
		const edge = isObject( from ) ? at.start : start;
		// An anchor does not say a start of nothing from the start; from the center, the end or the inset the start is said even when it is 0px.
		if ( edge !== undefined && ( ! isObject( from ) || ! isZero( edge ) || ( typeof at.mode === 'string' && at.mode !== 'start' ) ) ) {
			axis.start = edge;
		}
		return { axis, size: isObject( from ) ? at.size : size };
	};
	const result: Attrs = { ...rest };
	const axes: Array< [ string, unknown, unknown, unknown, string ] > = [ [ 'inline', inlineStart, width, anchor?.horizontal, 'width' ], [ 'block', blockStart, height, anchor?.vertical, 'height' ] ];
	for ( const [ name, start, size, from, sizeKey ] of axes ) {
		const { axis, size: wide } = axisOf( start, size, from );
		if ( wide !== undefined ) {
			axis[ sizeKey ] = wide;
		}
		if ( Object.keys( axis ).length ) {
			result[ name ] = axis;
		}
	}
	if ( anchor && anchor.reference !== undefined && anchor.reference !== 'page' ) {
		result.reference = anchor.reference;
	}
	return result;
}
