import { describe, it } from "node:test";
import assert from "node:assert";
import { spaceChords } from "../src/chordSpacing.js";

describe( "chord spacing tests", () => {
	it( "adds spaces before the next chord when a chord is wider than its lyric", () => {
		assert.equal( spaceChords( "Oh [F/C]ni - [C7/Bb]ght" ), "Oh [F/C]ni -    [C7/Bb]ght" );
		assert.equal( spaceChords( "[A][B]" ), "[A]      [B]" );
	} );

	it( "leaves chords that already have room alone", () => {
		const line = "[F]O holy night the [Bb]stars are brightly [F]shining";
		assert.equal( spaceChords( line ), line );
	} );

	it( "hyphenates a word split by a chord", () => {
		assert.equal( spaceChords( "glo[C7/Bb]ry" ), "glo[C7/Bb]ry" );
		assert.equal( spaceChords( "[C7/Bb]glo[F]ry" ), "[C7/Bb]glo -      [F]ry" );
	} );

	it( "doesn't space a chord with nothing after it", () => {
		assert.equal( spaceChords( "Words [C7/Bb]" ), "Words [C7/Bb]" );
	} );

	it( "can be run again without adding more", () => {
		const once = spaceChords( "[Dm]voi - [Bbm/Db]ces [C7/Bb]a[F]b" );
		assert.notEqual( once, "[Dm]voi - [Bbm/Db]ces [C7/Bb]a[F]b" );
		assert.equal( spaceChords( once ), once );
	} );

	it( "skips directives, comments, and tabs", () => {
		const text = "{title: [A][B]}\n# [A][B]\n{start_of_tab}\n[A][B]\n{end_of_tab}\n[A][B]";
		assert.equal( spaceChords( text ), "{title: [A][B]}\n# [A][B]\n{start_of_tab}\n[A][B]\n{end_of_tab}\n[A]      [B]" );
	} );
} );
