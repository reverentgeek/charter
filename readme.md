# Charter

Got a folder full of ChordPro files and wish they looked like something you'd actually want on a music stand? Charter turns `.chordpro` and `.cho` files into clean HTML chord charts and renders them to PDF.

It takes something like this...

![chordpro sample](./docs/chordpro-sample.jpg)

...and turns it into something like this!

![Chart sample](./docs/chart-sample.jpg)

## What you'll need

Before we get started, make sure you have these installed:

- [Node.js](https://nodejs.org/) version 22.16 or higher (22.x), or version 24 or higher
- [pnpm](https://pnpm.io/)
- [Git](https://git-scm.com/)

## Getting set up

1. Clone the source code using Git.
2. Open your terminal or command prompt and change to the source code folder.
3. Install the dependencies.

```sh
pnpm install
```

> **Note:** Cloning matters here! The install step configures a Git hook, so installing from a downloaded zip file will fail.

### Installing the command-line app

If you'd like to use Charter from anywhere in your terminal (and I think you will), install it as a command-line interface (CLI) app.

```sh
npm install -g .
```

Now you have a `chord-charter` command you can run from any folder.

## Using the CLI

Let's make some charts! There's a sample ChordPro file included in the `charts` folder, so you can try things out right away.

```sh
chord-charter -f charts/amazing-grace.chordpro -o amazing-grace.pdf
```

### Convert one file

Point `chord-charter` at a ChordPro file, and you get a PDF. If you don't say where to put it, the `.pdf` file is saved in the same folder as the ChordPro file.

```sh
chord-charter -f path/to/chartfile.chordpro
```

Want to choose the name or location yourself? Add the output file.

```sh
chord-charter -f path/to/chartfile.chordpro -o path/to/chordchart.pdf
```

### Convert a whole folder

You can also convert a folder of charts in one go. Charter picks up every file ending with `.chordpro` or `.cho`. If you leave off the output folder, the PDFs are saved right next to the source files.

```sh
chord-charter -f path/to/chartfiles -o path/to/savepdfs
```

### Save as HTML instead

Prefer to view a chart in the browser? Add `--html`.

```sh
chord-charter -f path/to/chartfile.chordpro --html
```

You'll also find an `assets` folder next to the HTML file. That's the stylesheets the chart needs to look right, so keep them together.

### Transpose to a new key

Need the song a little higher or lower? Add `-t` (or `--transpose`) with a number of half steps, or with the key you want.

```sh
chord-charter -f path/to/chartfile.chordpro -t 2
chord-charter -f path/to/chartfile.chordpro -t -3
chord-charter -f path/to/chartfile.chordpro -t Bb
```

The key and every lettered chord move together. Charter spells the new chords to fit the new key, so a song in F comes out with `Bb`, not `A#`. Nashville numbers stay as they are, since they're already relative to the key; only the key at the top changes. If a chart has no `{key}`, Charter works the key out from its chords: which key they fit best, which chord the song keeps coming home to, and its cadences. So a chart that loops `Em C G D` is read as being in G. Giving a key moves the key's root note, so `-t A` on a song in `Em` gives you `Am`.

### Turn it into a number chart

Add `-n` (or `--numbers`) to write the chords as Nashville numbers instead of letters: in G, `Em7` becomes `6m7` and `D/F#` becomes `5/7`. Chords outside the key get a flat or sharp (`F` in G is `b7`), and a minor key is numbered from its relative major, so `Em C G D` in E minor is `6m 4 1 5`. If the chart has no `{key}`, Charter works it out from the chords and adds it to the chart, since a number chart isn't much use without one.

```sh
chord-charter -f path/to/chartfile.chordpro -n
```

Combine it with `-t` to change the key printed at the top; the numbers stay the same in any key.

### All the options

|Option|Description|
|:---|:---|
|`--help`|Show help|
|`--version`|Show version number|
|`-f`, `--source`|Path to file or folder of chordpro files to convert (required)|
|`-o`, `--out`|Path to destination file or folder. If none specified, the output will be saved in the same path as the chordpro file(s).|
|`--temp`|Specify path to an existing folder for generating intermediate files. Defaults to a folder in the system temp directory that is removed when finished. Ignored when using `--html`.|
|`--html`|Save as HTML instead of PDF|
|`--columns`|Use two-column format (doesn't work well with all charts)|
|`--space-chords`|Add spaces to the lyrics wherever a chord is wider than the words under it, so chords don't bump into each other. Your chart file isn't changed.|
|`-n`, `--numbers`|Write the chords as Nashville numbers|
|`-t`, `--transpose`|Transpose by a number of half steps (like `2` or `-3`) or to a key (like `A` or `Bb`)|

## Working from the source folder

Don't want to install the CLI? No problem. You can drop your charts into the project and run everything with `pnpm`.

> **Note:** These commands empty the `build` and `pdf` folders before generating new files. If there's a PDF in there you want to keep, move it somewhere safe first!

### Convert your charts to PDF

Put your `.chordpro` or `.cho` files in the `charts` folder and run:

```sh
pnpm start
```

You'll find the HTML files in the `build` folder and the PDFs in the `pdf` folder.

For the two-column format, run this instead:

```sh
pnpm run convert:columns
```

### Preview your charts as HTML

If you only want the HTML (handy when you're tweaking a chart and don't need a PDF every time), put your `.chordpro` or `.cho` files in the `charts` folder and run:

```sh
pnpm run build
```

Open the files in the `build` folder with your browser to take a look. For the two-column format, run `pnpm run build:columns` instead.

## Running the web app

There's also a browser version: paste or open a ChordPro file, see the chart as you type, then print it, save it as a PDF from the print dialog, or download it as a single HTML file. Everything happens in the browser, so charts are never uploaded anywhere. If you paste or open a "chords over text" chart (chords on their own line above the lyrics), it's converted to ChordPro for you. Use the **Transpose** buttons above the preview to move the chart up or down a half step at a time, and turn on **Numbers** to see it as a Nashville number chart. If chords bump into each other, click **Space chords** to add spaces to the lyrics wherever a chord is wider than the words under it (Undo in the editor takes it back). Printing and downloading use what you see in the preview, and apart from Space chords, your ChordPro text stays as you wrote it.

```sh
pnpm run build:web
```

That creates a static site in the `dist` folder. It needs to be served over HTTP (opening `index.html` straight from disk won't work), so to try it locally:

```sh
npx serve dist
```

Every push to `main` builds the site and deploys it to GitHub Pages (see `.github/workflows/pages.yml`). To host it somewhere else, upload the `dist` folder to any static host.

Happy charting! 🎸
