// Spaces out ChordPro text so chords don't bump into each other: when the lyric under a chord is
// narrower than the chord, spaces are added before the next chord. Works on the text, not the parsed
// chart, so the result can be read and edited like any other chart.

const chordPattern = /(\[[^\]]*\])/;
const spaceWidth = 0.35;
// The chart font is proportional, so widths are estimated in ems: a space or "i" is much narrower than "m".
const narrow = new Set( "ijl'’|.,:;!" );
const slim = new Set( "frt()[]-/\\" );
const wide = new Set( "mwMW" );
// A chord is bold, with a small raised quality and a little padding after it
const chordScale = 1.05;
const chordPadding = 0.4;
const blockStart = /^\{\s*(start_of_tab|sot|start_of_grid|sog)\b/i;
const blockEnd = /^\{\s*(end_of_tab|eot|end_of_grid|eog)\b/i;

function charWidth( char ) {
	if ( char === " " ) {
		return spaceWidth;
	}
	if ( narrow.has( char ) ) {
		return 0.3;
	}
	if ( slim.has( char ) ) {
		return 0.42;
	}
	if ( wide.has( char ) ) {
		return 0.95;
	}
	return /\p{Lu}/u.test( char ) ? 0.72 : 0.6;
}

function textWidth( text ) {
	let width = 0;
	for ( const char of text ) {
		width += charWidth( char );
	}
	return width;
}

function spaces( width ) {
	return " ".repeat( Math.max( 1, Math.ceil( width / spaceWidth ) ) );
}

// A chord whose lyric runs straight into the next chord's lyric splits a word ("glo[F]ry"),
// so the gap gets a hyphen ("glo - [F]ry"), the way syllables are already split in a chart.
function spaceLine( line, gap ) {
	const parts = line.split( chordPattern );
	// parts: text before the first chord, then a chord and the lyric under it, in turn
	for ( let k = 1; k < parts.length - 2; k += 2 ) {
		const chord = parts[k].slice( 1, -1 );
		const lyric = parts[k + 1];
		const need = textWidth( chord ) * chordScale + chordPadding + gap * spaceWidth - textWidth( lyric );
		if ( need <= 0 ) {
			continue;
		}
		const splitsWord = /\S$/.test( lyric ) && /^[\p{L}\p{N}'’]/u.test( parts[k + 3] ?? "" );
		parts[k + 1] = splitsWord ? `${ lyric } -${ spaces( need - textWidth( " -" ) ) }` : lyric + spaces( need );
	}
	return parts.join( "" );
}

// gap is about how many spaces there are between the end of one chord and the start of the next
export function spaceChords( text, gap = 2 ) {
	let inBlock = false;
	return text.split( "\n" ).map( ( line ) => {
		const trimmed = line.trim();
		if ( blockStart.test( trimmed ) ) {
			inBlock = true;
		} else if ( blockEnd.test( trimmed ) ) {
			inBlock = false;
		} else if ( !inBlock && !trimmed.startsWith( "{" ) && !trimmed.startsWith( "#" ) ) {
			return spaceLine( line, gap );
		}
		return line;
	} ).join( "\n" );
}
