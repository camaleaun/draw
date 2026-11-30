/**
 * Where a block is hidden. The model keeps `hidden: true` (in the editor and in the published content) or `hidden: { edit?: true, view?: true }` (in one of them);
 * a block says it in `metadata.blockVisibility` (`false` for both, `{ editor: false }` or `{ published: false }` for one: docs/decisions/0011). The drawing code reads a
 * boolean, so a host says the place first: `inContext( elements, 'edit' | 'view' )` gives the elements with `hidden` as a boolean for that place. The same as `Visibility.php`.
 */
export type Hidden = true | { edit?: true; view?: true };
export type Place = 'edit' | 'view';

type WithHidden = { hidden?: unknown; children?: unknown };

/** Whether an element is hidden in a place: hidden in both (`true`), or in that place. */
export function hiddenIn( el: { hidden?: unknown }, place: Place ): boolean {
	const hidden = el.hidden;
	if ( hidden === true ) {
		return true;
	}
	return !! hidden && typeof hidden === 'object' && ( hidden as Record< string, unknown > )[ place ] === true;
}

/** The elements as they are in a place: `hidden` is `true` for what is hidden there and is not there for the rest; a group's children too. The original is not changed. */
export function inContext< T extends WithHidden >( elements: T[], place: Place ): T[] {
	return elements.map( ( el ) => {
		const { hidden, ...rest } = el;
		const next = { ...rest, ...( hiddenIn( el, place ) ? { hidden: true } : {} ) } as T;
		if ( Array.isArray( ( el as { children?: unknown } ).children ) ) {
			( next as { children?: unknown } ).children = inContext( ( el as unknown as { children: T[] } ).children, place );
		}
		return next;
	} );
}
