/**
 * Operations on a design by the id of an element, for an agent that changes a part of a template without sending it whole: `set` (merge
 * attributes; null takes one away), `insert` (an element at an index of the page or of a group), `remove` and `move`. All or nothing: when an
 * operation cannot be done, nothing is changed and the error says which operation (by its place in the list) and why. The same as Patch::apply()
 * in packages/php/src/Patch.php (the fixtures in packages/fixtures/patch.json).
 */

type El = { id?: string; type?: string; children?: El[]; [ key: string ]: unknown };
type Design = { elements?: El[]; [ key: string ]: unknown };
export type PatchOp = { op: string; id?: string; attrs?: Record< string, unknown >; element?: El; parent?: string | null; index?: number };
export type PatchResult< D > = { ok: true; design: D } | { ok: false; error: { op: number; code: string } };

const MAX_OPS = 200;

/** The path of indexes to an element (`children` between them), or null. */
function pathTo( elements: El[], id: string ): number[] | null {
	for ( let i = 0; i < elements.length; i++ ) {
		if ( elements[ i ].id === id ) {
			return [ i ];
		}
		const inside = pathTo( elements[ i ].children ?? [], id );
		if ( inside ) {
			return [ i, ...inside ];
		}
	}
	return null;
}

/** The list that holds the element at the end of a path. */
function listOf( elements: El[], path: number[] ): El[] {
	let list = elements;
	for ( const i of path.slice( 0, -1 ) ) {
		list = list[ i ].children as El[];
	}
	return list;
}

const idsOf = ( element: El ): string[] => [ String( element.id ?? '' ), ...( element.children ?? [] ).flatMap( idsOf ) ];

/** Puts an element in the list of the page or of a group, at an index (the end when none). An error code, or null. */
function put( elements: El[], parent: string | null, element: El, index: number | null ): string | null {
	let list = elements;
	if ( parent !== null ) {
		const at = pathTo( elements, parent );
		if ( ! at ) {
			return 'unknown_id';
		}
		const group = listOf( elements, at )[ at[ at.length - 1 ] ];
		if ( group.type !== 'group' ) {
			return 'not_a_group';
		}
		group.children = group.children ?? [];
		list = group.children;
	}
	const at = index === null ? list.length : Math.max( 0, Math.min( index, list.length ) );
	list.splice( at, 0, element );
	return null;
}

/** One operation, on the elements it is given. An error code, or null. */
function one( elements: El[], op: PatchOp ): string | null {
	const kind = String( op.op ?? '' );
	const id = String( op.id ?? '' );
	const index = typeof op.index === 'number' || ( typeof op.index === 'string' && op.index !== '' && ! Number.isNaN( Number( op.index ) ) ) ? Math.trunc( Number( op.index ) ) : null;
	if ( kind === 'insert' ) {
		const element = op.element && typeof op.element === 'object' && ! Array.isArray( op.element ) ? op.element : null;
		if ( ! element || String( element.id ?? '' ) === '' || String( element.type ?? '' ) === '' ) {
			return 'bad_op';
		}
		if ( idsOf( element ).some( ( next ) => pathTo( elements, next ) ) ) {
			return 'duplicate_id';
		}
		return put( elements, op.parent !== undefined && op.parent !== null ? String( op.parent ) : null, element, index );
	}
	if ( ! [ 'set', 'remove', 'move' ].includes( kind ) || id === '' ) {
		return 'bad_op';
	}
	const at = pathTo( elements, id );
	if ( ! at ) {
		return 'unknown_id';
	}
	const list = listOf( elements, at );
	const last = at[ at.length - 1 ];
	if ( kind === 'set' ) {
		const attrs = op.attrs && typeof op.attrs === 'object' && ! Array.isArray( op.attrs ) ? op.attrs : null;
		if ( ! attrs || 'id' in attrs || 'type' in attrs || 'children' in attrs ) {
			return 'bad_op';
		}
		for ( const [ key, value ] of Object.entries( attrs ) ) {
			if ( value === null ) {
				delete list[ last ][ key ];
			} else {
				list[ last ][ key ] = value;
			}
		}
		return null;
	}
	const element = list[ last ];
	if ( kind === 'remove' ) {
		list.splice( last, 1 );
		return null;
	}
	// Move: not into itself or into what it holds.
	const parent = op.parent !== undefined && op.parent !== null ? String( op.parent ) : null;
	if ( parent !== null && idsOf( element ).includes( parent ) ) {
		return 'cycle';
	}
	const copy = structuredClone( elements );
	listOf( copy, at ).splice( last, 1 );
	const code = put( copy, parent, structuredClone( element ), index );
	if ( code === null ) {
		elements.splice( 0, elements.length, ...copy );
	}
	return code;
}

/** Applies the operations to a design (the design given is not changed). */
export function applyPatch< D extends Design >( design: D, ops: PatchOp[] ): PatchResult< D > {
	const next = structuredClone( design );
	next.elements = [ ...( next.elements ?? [] ) ];
	if ( ops.length > MAX_OPS ) {
		return { ok: false, error: { op: 0, code: 'too_many' } };
	}
	for ( let i = 0; i < ops.length; i++ ) {
		const op = ops[ i ];
		const code = op && typeof op === 'object' && ! Array.isArray( op ) ? one( next.elements, op ) : 'bad_op';
		if ( code !== null ) {
			return { ok: false, error: { op: i, code } };
		}
	}
	return { ok: true, design: next };
}
