# Changelog

All notable changes to this project are documented in this file.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and the project adheres to [Semantic Versioning](https://semver.org/).

## [1.3.4] - 2026-12-28

### Fixed

- Keep a remote edit when a late echo arrives
- Never import a file into another note

### Performance

- Drop the note copy kept by each save
- Build the highlighting once per notation

## [1.3.3] - 2026-12-27

### Fixed

- Save an edit into the note on screen
- Do not resend a note after switching

### Documentation

- Explain how to verify the release tags
- Add a governance page
- Describe the architecture
- State security requirements and assurance
- Add a quick start, roadmap and achievements
- Tighten the coding and test policy

## [1.3.2] - 2026-11-19

### Fixed

- **chordpro:** Spell a transposed key by its signature

## [1.3.1] - 2026-11-19

### Performance

- **abc:** Count the bars of a source once

## [1.3.0] - 2026-11-19

### Added

- **abc:** Play the tune under the cursor

### Fixed

- **relay:** Ignore messages from other windows
- **chordpro:** Keep tabs and CRLF when transposing
- **png:** Scale an export to fit the canvas
- **alphatex:** Resolve every pending render
- **workspace:** Save the last dragged split

### Documentation

- Add logo and header assets to README

## [1.2.0] - 2026-10-27

### Added

- **workspace:** Resize the panes by dragging

### Fixed

- **alphatex:** Match the staff size of abcjs
- **editor:** Narrow the line number gutter

## [1.1.0] - 2026-10-27

### Added

- **chordpro:** Read and write ChordPro
- **chordpro:** Draw song sheets
- **chordpro:** Add the ChordPro engine

### Documentation

- Describe ChordPro

## [1.0.1] - 2026-10-27

### Fixed

- **abc:** Read warning text with an inert parser

### Documentation

- Show the OpenSSF Best Practices badge

## [1.0.0] - 2026-10-27

### Added

- **alphatex:** Import score files into alphaTex
- Print the score or save it as PDF

### Fixed

- **csp:** Default to the plugin's own origin
- **a11y:** Give secondary text AA contrast
- **a11y:** Name text tools by what they show
- **a11y:** Let the keyboard scroll every pane

### Documentation

- Record why Verovio is left out
- List import and printing
- Describe 1.0 and the community export
- Refresh the screenshots

## [0.4.0] - 2026-10-27

### Added

- Lay the music out in one long system
- Loop the selection
- Format the source
- Insert from a drawer with the bars hidden

### Fixed

- Keep the bar toggle next to the notation

### Documentation

- List the layouts, selection loop and format

## [0.3.0] - 2026-10-27

### Added

- **alphatex:** Draw at the size of the ABC staff
- **alphatex:** Place notes on the track's tuning
- Open each notation's example
- Add a metronome and a count-in

### Fixed

- **alphatex:** Hide the overlapping tuning legend
- **abc:** Play every track on the piano

### Documentation

- Show more of each notation in the examples
- Show both examples and bass tracks
- List the metronome and the count-in

## [0.2.0] - 2026-10-27

### Added

- **alphatex:** Write alphaTex for the toolbar
- **alphatex:** Highlight alphaTex and its tags
- Let engines offer views and track controls
- Show why an export failed
- **alphatex:** Render, play and export alphaTex

### Documentation

- Document the alphaTex engine

## [0.1.1] - 2026-10-26

### Fixed

- Show the caret and selection in the source
- Set the panes apart on dark themes

## [0.1.0] - 2026-10-26

### Added

- Connect to Standard Notes
- Add the Stave icon
- Add the editor workspace
- Color the source with the theme
- **abc:** Write ABC for toolbar commands
- **abc:** Highlight ABC and complete its fields
- **abc:** Ship piano samples for playback
- **abc:** Render, play and export ABC
- Transpose from the toolbar
- Focus the source on a clicked note

### Fixed

- Let Standard Notes open the editor
- Show why playback failed
- **abc:** Play the piano samples at full volume

### Documentation

- Record the architecture decisions
- Add the README and project policies
- Document the ABC engine
