// Paths are relative to the built site (see tools/web.js), where src/ is published as lib/.
import { parse } from "./lib/chordpro.js";
import { render } from "./lib/html.js";
import { setMetadata, metadataFields } from "./lib/metadata.js";
import { isChordsOverText, toChordPro } from "./lib/chordsOverText.js";
import { spaceChords } from "./lib/chordSpacing.js";
import { findKey, toNumbers, transpose, transposeKey } from "./lib/transpose.js";

const source = document.querySelector( "#source" );
const preview = document.querySelector( "#preview" );
const message = document.querySelector( "#message" );
const notice = document.querySelector( "#notice" );
const metadataForm = document.querySelector( "#metadata" );
const editorPane = document.querySelector( "#editor-pane" );
const fileInput = document.querySelector( "#file" );
const columnsToggle = document.querySelector( "#columns" );
const numbersToggle = document.querySelector( "#numbers" );
const printButton = document.querySelector( "#print" );
const downloadButton = document.querySelector( "#download" );
const transposeDown = document.querySelector( "#transpose-down" );
const transposeUp = document.querySelector( "#transpose-up" );
const transposeValue = document.querySelector( "#transpose-value" );

const renderDelay = 200;
let renderTimer;
let fileName = "";
let standaloneCss;
let unconverted = "";
let transposeSteps = 0;
const maxSteps = 11;

function setReady( ready ) {
	printButton.disabled = !ready;
	downloadButton.disabled = !ready;
}

function showChart( html ) {
	// Replacing srcdoc reloads the frame, so put the reader back where they were.
	const scrollY = preview.contentWindow ? preview.contentWindow.scrollY : 0;
	preview.addEventListener( "load", () => preview.contentWindow.scrollTo( 0, scrollY ), { once: true } );
	preview.srcdoc = html;
}

// Fills the metadata form from the chart, leaving alone the field someone is typing in.
function syncForm( chart ) {
	for ( const name of metadataFields ) {
		const field = metadataForm.elements[name];
		const value = name === "artist" ? chart.artist.join( "\n" ) : chart[name];
		if ( field !== document.activeElement && field.value !== value ) {
			field.value = value;
		}
	}
}

// Shows how far the chart is moved and, when it has a key, the key it lands in.
function syncTranspose( chart ) {
	const key = findKey( chart );
	const offset = transposeSteps > 0 ? `+${ transposeSteps }` : String( transposeSteps );
	transposeValue.textContent = key && transposeSteps !== 0 ? `${ offset } (${ transposeKey( key, transposeSteps ).name }${ key.minor ? "m" : "" })` : offset;
	transposeDown.disabled = !key || transposeSteps <= -maxSteps;
	transposeUp.disabled = !key || transposeSteps >= maxSteps;
}

// Transposing moves the key, so it comes before numbers; the numbers themselves stay the same in any key.
function renderChart( chart, options = {} ) {
	const transposed = transpose( chart, transposeSteps );
	return render( numbersToggle.checked ? toNumbers( transposed ) : transposed, { columns: columnsToggle.checked, ...options } );
}

function update() {
	clearTimeout( renderTimer );
	message.textContent = "";
	try {
		const chart = parse( source.value );
		syncForm( chart );
		syncTranspose( chart );
		if ( source.value.trim() === "" ) {
			showChart( "" );
			setReady( false );
			return;
		}
		showChart( renderChart( chart ) );
		setReady( true );
	} catch ( err ) {
		console.error( err );
		message.textContent = "This chart could not be read. Check the ChordPro text and try again.";
		setReady( false );
	}
}

function scheduleUpdate() {
	clearTimeout( renderTimer );
	renderTimer = setTimeout( update, renderDelay );
}

// Chords-over-text is converted on the way in; the original is kept so the conversion can be undone.
function loadText( text ) {
	const converted = isChordsOverText( text );
	unconverted = converted ? text : "";
	notice.hidden = !converted;
	source.value = converted ? toChordPro( text ) : text;
	update();
}

function setSource( text, name = "" ) {
	fileName = name.replace( /\.[^.]+$/, "" );
	transposeSteps = 0;
	loadText( text );
}

async function openFile( file ) {
	if ( file ) {
		setSource( await file.text(), file.name );
	}
}

async function fetchOk( url ) {
	const res = await fetch( url );
	if ( !res.ok ) {
		throw new Error( `Unable to load ${ url } (${ res.status })` );
	}
	return res;
}

// A downloaded chart has no assets folder beside it, so the stylesheet is embedded.
async function loadStandaloneCss() {
	const res = await fetchOk( "./assets/styles.css" );
	return res.text();
}

async function download() {
	try {
		standaloneCss ??= await loadStandaloneCss();
		const chart = parse( source.value );
		const html = renderChart( chart, { css: standaloneCss } );
		const name = ( fileName || chart.title || "chart" ).replace( /[\\/:*?"<>|]+/g, " " ).trim();
		const link = document.createElement( "a" );
		link.href = URL.createObjectURL( new Blob( [ html ], { type: "text/html" } ) );
		link.download = `${ name }.html`;
		link.click();
		URL.revokeObjectURL( link.href );
	} catch ( err ) {
		console.error( err );
		message.textContent = "The chart could not be downloaded. Check your connection and try again.";
	}
}

source.addEventListener( "input", () => {
	notice.hidden = true;
	scheduleUpdate();
} );
// A paste that replaces the whole chart is treated like opening a file.
source.addEventListener( "paste", ( e ) => {
	const text = e.clipboardData.getData( "text/plain" );
	const replacesAll = source.selectionStart === 0 && source.selectionEnd === source.value.length;
	if ( replacesAll && isChordsOverText( text ) ) {
		e.preventDefault();
		loadText( text );
	}
} );
document.querySelector( "#undo-convert" ).addEventListener( "click", () => {
	source.value = unconverted;
	notice.hidden = true;
	update();
} );
metadataForm.addEventListener( "input", ( e ) => {
	notice.hidden = true;
	const scrollTop = source.scrollTop;
	source.value = setMetadata( source.value, e.target.name, e.target.value );
	source.scrollTop = scrollTop;
	scheduleUpdate();
} );
// Spacing rewrites the text the way typing would, so Undo in the editor takes it back.
document.querySelector( "#space-chords" ).addEventListener( "click", () => {
	const spaced = spaceChords( source.value );
	if ( spaced === source.value ) {
		return;
	}
	const scrollTop = source.scrollTop;
	source.focus();
	source.select();
	if ( !document.execCommand( "insertText", false, spaced ) ) {
		source.value = spaced;
		source.dispatchEvent( new Event( "input" ) );
	}
	source.setSelectionRange( 0, 0 );
	source.scrollTop = scrollTop;
} );
// Once a field is left, show it the way the chart reads it (trimmed, blank artist lines dropped).
metadataForm.addEventListener( "change", update );
metadataForm.addEventListener( "submit", e => e.preventDefault() );
columnsToggle.addEventListener( "change", update );
numbersToggle.addEventListener( "change", update );
function shiftKey( steps ) {
	transposeSteps = Math.max( -maxSteps, Math.min( maxSteps, transposeSteps + steps ) );
	update();
}
transposeDown.addEventListener( "click", () => shiftKey( -1 ) );
transposeUp.addEventListener( "click", () => shiftKey( 1 ) );
document.querySelector( "#open" ).addEventListener( "click", () => fileInput.click() );
fileInput.addEventListener( "change", async () => {
	await openFile( fileInput.files[0] );
	fileInput.value = "";
} );

document.querySelector( "#sample" ).addEventListener( "click", async () => {
	try {
		const res = await fetchOk( "./sample.cho" );
		setSource( await res.text() );
	} catch ( err ) {
		console.error( err );
		message.textContent = "The sample chart could not be loaded.";
	}
} );

document.querySelector( "#clear" ).addEventListener( "click", () => {
	setSource( "" );
	source.focus();
} );

editorPane.addEventListener( "dragover", ( e ) => {
	e.preventDefault();
	editorPane.classList.add( "dragging" );
} );
editorPane.addEventListener( "dragleave", () => editorPane.classList.remove( "dragging" ) );
editorPane.addEventListener( "drop", ( e ) => {
	e.preventDefault();
	editorPane.classList.remove( "dragging" );
	openFile( e.dataTransfer.files[0] );
} );

printButton.addEventListener( "click", () => {
	preview.contentWindow.focus();
	preview.contentWindow.print();
} );
downloadButton.addEventListener( "click", download );

update();
