import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";
import * as sass from "sass";

import { render } from "./html.js";
import { parse } from "./chordpro.js";
import { renderPdf } from "./pdf.js";
import { parseTranspose, toNumbers, transpose } from "./transpose.js";
import { spaceChords } from "./chordSpacing.js";

const __dirname = import.meta.dirname;

function rename( file, isPdf ) {
	const ext = isPdf ? ".pdf" : ".html";
	return path.basename( file, path.extname( file ) ) + ext;
}

async function exists( pathToCheck ) {
	try {
		await fs.access( pathToCheck );
		return true;
	} catch {
		return false;
	}
}

async function validate( config ) {
	const transposeBy = config.transpose === undefined ? 0 : parseTranspose( config.transpose );
	const isPdf = !config.html;
	const isHtml = !!config.html;
	const isTempDir = !isHtml && !config.temp;

	const pathExists = await exists( config.source );
	if ( !pathExists ) {
		throw new Error( "The path to the chordpro file(s) does not appear to be valid." );
	}
	const stats = await fs.lstat( config.source );
	const isFolder = stats.isDirectory();
	const isFile = stats.isFile();

	if ( !isFile && !isFolder ) {
		throw new Error( "The path to the chordpro file(s) does not appear to be valid." );
	}

	if ( config.out ) {
		let outExists = await exists( config.out );
		if ( !outExists ) {
			outExists = await exists( path.dirname( config.out ) );
		}

		if ( !outExists ) {
			throw new Error( "The path to the output file/folder does not appear to be valid." );
		}
		if ( isFolder ) {
			const ext = path.extname( config.out );
			if ( ext ) {
				config.out = path.dirname( config.out );
			}
		} else {
			const ext = path.extname( config.out );
			if ( !ext ) {
				const newFile = rename( config.source, isPdf );
				config.out = path.join( config.out, newFile );
			}
		}
	} else {
		if ( isFolder ) {
			config.out = config.source;
		} else {
			const newFile = rename( config.source, isPdf );
			const dir = path.dirname( config.source );
			config.out = path.join( dir, newFile );
		}
	}

	if ( config.temp ) {
		const tempExists = await exists( config.temp );
		if ( !tempExists ) {
			throw new Error( "The path to the temp folder does not appear to be valid." );
		}
		const tempStats = await fs.lstat( config.temp );
		if ( !tempStats.isDirectory() ) {
			throw new Error( "The path to the temp folder does not appear to be valid." );
		}
	}
	let buildFolder;
	if ( isTempDir && !isHtml ) {
		buildFolder = path.join( os.tmpdir(), "chord-charter-build" );
	} else if ( config.temp && !isHtml ) {
		buildFolder = path.resolve( config.temp );
	} else {
		buildFolder = isFile && isHtml ? path.dirname( path.resolve( config.out ) ) : path.resolve( config.out );
	}

	return {
		src: path.resolve( config.source ),
		dst: path.resolve( config.out ),
		buildFolder,
		isFolder,
		isFile,
		isTempDir,
		isHtml,
		isPdf,
		columns: !!config.columns,
		spaceChords: !!config.spaceChords,
		numbers: !!config.numbers,
		transposeBy
	};
}

async function getAllChordProFiles( folder ) {
	const files = await fs.readdir( folder );
	return files.filter( f => f.endsWith( ".cho" ) || f.endsWith( ".chordpro" ) )
		.map( f => path.join( folder, f ) );
}

async function renderSass( assetsFolder, sassFile, cssFile ) {
	const sassFilePath = path.join( __dirname, "sass", sassFile );
	const res = sass.compile( sassFilePath );

	await fs.writeFile( path.join( assetsFolder, cssFile ), res.css );
}

async function renderAssets( buildFolder ) {
	const assetsFolder = path.join( buildFolder, "assets" );
	await fs.mkdir( assetsFolder, { recursive: true } );
	await renderSass( assetsFolder, "styles.scss", "styles.css" );
	await renderSass( assetsFolder, "tablestyles-columns.scss", "tablestyles-columns.css" );
	await renderSass( assetsFolder, "tablestyles.scss", "tablestyles.css" );
}

async function saveChordProFileAsHtml( src, dst, { columns, numbers, spaceChords: spaced, transposeBy } ) {
	const text = await fs.readFile( src, "utf8" );
	let chart = parse( spaced ? spaceChords( text ) : text );
	if ( transposeBy ) {
		chart = transpose( chart, transposeBy );
	}
	if ( numbers ) {
		chart = toNumbers( chart );
	}
	const chartHtml = await render( chart, { columns } );
	await fs.writeFile( dst, chartHtml, { encoding: "utf8" } );
}

export async function execute( config ) {
	const cfg = await validate( config );
	// console.log( cfg );
	const files = cfg.isFolder ? await getAllChordProFiles( cfg.src ) : [ cfg.src ];
	const buildFiles = [];
	if ( files.length === 0 ) {
		throw new Error( "No chordpro files found." );
	}
	// console.log( files );
	if ( cfg.isTempDir ) {
		await fs.mkdir( cfg.buildFolder, { recursive: true } );
	}
	await renderAssets( cfg.buildFolder );
	for ( let i = 0; i < files.length; i++ ) {
		const dst = cfg.isFile ? path.join( cfg.buildFolder, rename( cfg.dst, false ) ) : path.join( cfg.buildFolder, rename( files[i], false ) );
		await saveChordProFileAsHtml( files[i], dst, cfg );
		buildFiles.push( dst );
	}
	if ( cfg.isPdf ) {
		const pdfFolder = cfg.isFile ? path.dirname( cfg.dst ) : cfg.dst;
		console.time( "time" );
		console.log( `rendering pdf${ buildFiles.length > 1 ? "s" : "" }...` );
		const files = buildFiles.map( ( f ) => {
			const src = `file://${ f }`;
			const dstFileName = path.basename( f, path.extname( f ) ) + ".pdf";
			const dst = path.join( pdfFolder, dstFileName );
			return { src, dst };
		} );
		await renderPdf( files );
		console.timeEnd( "time" );
		if ( cfg.isTempDir ) {
			fs.rm( cfg.buildFolder, { recursive: true, force: true } );
		}
	} else if ( cfg.isTempDir ) {
		fs.rm( cfg.buildFolder, { recursive: true, force: true } );
	}
}
