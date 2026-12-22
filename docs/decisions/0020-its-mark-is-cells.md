# 0020: Its mark is Cells

## Status

accepted

## Date

2026-12-22

## Context

The app's first icon was a crescent over water, drawn quickly so that the Windows app had one. Its owner asked for a better
mark before it is public. Six directions were drawn and laid side by side, each at 16, 32, 128 and 512 px, by night and by day. The
owner chose one of them, Cells, and asked that it alone be kept.

## Decision

Moonforge's mark is **Cells**: an M set in memory. Twenty-five cells in five rows of five, twelve of them set and the one in the
middle lit, as the app shows what ran step by step. It has two drawings, as icons do: a small one on 16 units, where each cell is two
pixels and each gap one, and a large one on 64 units. Each is drawn for night and for day, in the app's own colours.

Where it is seen:

- **A tab**: the small drawing with no ground, in the day's colours, and in the night's where the browser is dark. It is written into
  the page's head, since the page is one file and fetches nothing.
- **A window, the taskbar and the Start menu**: the drawing on a tile of the app's night, at 16, 24, 32, 48, 64 and 256 px. The small
  drawing is used up to 64 px and the large one above.
- **The README**: the mark with the word Moonforge beside it, drawn in thin strokes with no font, the night's or the day's by what
  the reader's page is.

## Reasons

- It is the owner's choice.
- At 16 px, where the mark is seen most, it is exact: every edge falls on a pixel.
- It says what the app does: cells of memory, and the one that just ran.
- An icon of a window or a menu cannot know whether the ground under it is light or dark, and a mark with no ground is lost on one
  of the two. A tile of the night is seen on both, and the first icon stood on one too.
- The icons are made from the two drawings by a script, so the mark is changed in one place.

## Alternatives considered

- **The other five directions.** The owner chose this one. The others are not kept, here or in the history.
- **The window's icon with no tile, in the night's colours.** It cannot be seen on a light taskbar.
- **A tile of the day.** It would be the only thing of the app that is light by night.
- **A package to make the icons.** The drawings are rectangles, and Node writes a PNG with what it has.

## Consequences

- A pixel letter is a common idea, and a lit grid leans towards a circuit board. The mark is always shown with its lit cell, which is
  what makes it this one.
- `desktop/icon.svg`, `desktop/icon.png`, `desktop/icon.ico` and the icon's line in `src/index.html` are written by
  `node desktop/icons.mjs`, and never by hand. A test fails where one of them is not what the drawings make.
- A window that is already installed keeps its old icon until `desktop/windows.sh` is run again.
- The crescent over water is gone from the app. It is in the history.

## Where it lives

`docs/logo/` (the drawings and the mark with the word, written by `docs/logo/make.mjs`), `desktop/icons.mjs` (the icons and the tab's
icon made from them), `desktop/icon.svg`, `desktop/icon.png`, `desktop/icon.ico`, `src/index.html`, `README.md`,
`scripts/mark.test.mjs`.
