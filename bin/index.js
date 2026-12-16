#!/usr/bin/env node
import { execute } from "../src/cli.js";
import yargs from "yargs/yargs";
import { hideBin } from "yargs/helpers";

const config = yargs( hideBin( process.argv ) )
	.usage( "Usage: $0 -f path/to/chordpro [-o path/to/file-or-folder]" )
	.option( "f", { alias: "source", describe: "Path to file or folder of chordpro files to convert", type: "string", require: true } )
	.option( "o", { alias: "out", describe: "Path to destination file or folder. If none specified, the output will be saved in the same path as the chordpro file(s).", type: "string" } )
	.option( "temp", { describe: "Specify path to temp folder for generating intermediate files.", type: "string" } )
	.option( "html", { describe: "Save as HTML instead of PDF", type: "boolean" } )
	.option( "columns", { describe: "Use two-column format", type: "boolean" } )
	.option( "space-chords", { describe: "Add spaces to the lyrics so chords don't bump into each other", type: "boolean" } )
	.option( "n", { alias: "numbers", describe: "Write the chords as Nashville numbers", type: "boolean" } )
	.option( "t", { alias: "transpose", describe: "Transpose by a number of half steps (2, -3) or to a key (A, Bb)", type: "string", requiresArg: true } )
	.parse();

// console.log( config );
execute( config )
	.then( () => console.log( "finished" ) )
	.catch( ( err ) => {
		// options.showHelp();
		console.log( err.message );
	} );

