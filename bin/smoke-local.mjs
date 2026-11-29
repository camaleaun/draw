// Checks that the Draw plugin installed on a local WordPress runs both packages: the PHP one (the blocks render a drawing on the front end) and the
// TypeScript one (the editor bundle registers the blocks in the block editor). Run after bin/install-local.sh.
//
// Usage: node bin/smoke-local.mjs <site url, e.g. http://localhost:8920> [login path]
// The login path defaults to /studio-auto-login (WordPress Studio): any address that leaves you logged in as an administrator will do.
import { chromium } from 'playwright-core';

const site = ( process.argv[ 2 ] || 'http://localhost:8920' ).replace( /\/$/, '' );
const login = process.argv[ 3 ] || '/studio-auto-login';
const browser = await chromium.launch( { channel: 'chrome' } );
const page = await browser.newPage();
const errors = [];
page.on( 'pageerror', ( e ) => errors.push( e.message ) );
let failed = false;
const check = ( ok, what ) => {
	console.log( ( ok ? 'ok   ' : 'FAIL ' ) + what );
	failed = failed || ! ok;
};

await page.goto( `${ site }${ login }?redirect_to=${ encodeURIComponent( `${ site }/wp-admin/post-new.php?post_type=page` ) }` );
await page.waitForFunction( () => window.wp?.data?.select?.( 'core/block-editor' ), null, { timeout: 60000 } );
// The TypeScript package: the editor bundle registered the blocks.
const registered = await page.evaluate( () => [ 'draw/frame', 'draw/rect', 'draw/text', 'draw/group' ].map( ( n ) => !! window.wp.blocks.getBlockType( n ) ) );
check( registered.every( Boolean ), 'the editor (TypeScript packages) registers draw/frame, rect, text and group' );
// A block made in the editor, with the position in the file's names.
const markup = await page.evaluate( () => {
	const { createBlock, serialize } = window.wp.blocks;
	return serialize( [ createBlock( 'draw/frame', { width: '200px', height: '100px' }, [ createBlock( 'draw/rect', { inlineStart: 10, blockStart: 20, width: 50, height: 30, fill: '#3858e9' } ) ] ) ] );
} );
check( markup.includes( '"inlineStart":10' ) && markup.includes( '"blockStart":20' ), 'the editor writes inlineStart and blockStart' );
// The PHP package: the same markup is drawn on the front end.
const html = await page.evaluate( async ( m ) => {
	const r = await window.wp.apiFetch( { path: '/wp/v2/pages', method: 'POST', data: { title: 'Draw smoke', status: 'draft', content: m } } );
	const view = await window.wp.apiFetch( { path: `/wp/v2/pages/${ r.id }?context=edit` } );
	await window.wp.apiFetch( { path: `/wp/v2/pages/${ r.id }`, method: 'DELETE', data: { force: true } } );
	return view.content.rendered;
}, markup );
check( html.includes( '<svg' ) && /<rect[^>]*x="10"/.test( html ) && /<rect[^>]*y="20"/.test( html ), 'the PHP package draws the rectangle at x 10 and y 20' );
check( ! errors.length, `no script errors${ errors.length ? ': ' + errors[ 0 ] : '' }` );
await browser.close();
process.exit( failed ? 1 : 0 );
