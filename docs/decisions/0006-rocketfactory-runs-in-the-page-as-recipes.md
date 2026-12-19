# 0006: rocketfactory runs in the page, as recipes

- Status: accepted
- Date: 2026-12-19

## Context

Parts of rocketfactory are to be tried here by hand, seen, timed and changed, and new ones prototyped before they are built. Its
engine already comes as WebAssembly whose commands are lines of words, with a list of every command and what it takes.

## Decision

A **recipe** is a component of a project: a text, one command of the engine a line, in the engine's own words. Moonforge adds one
thing, a stroke's `path`, since a stroke is not one command but many samples. The page carries a recipe out in a worker, from nothing
each time, and keeps the picture, the time and the layers after every step, so that going back a step costs nothing.

Whatever changes a recipe by hand (a slider, a stroke drawn on the picture, a step added from the list) changes its text. The text is
always the whole of it.

A shader may read the picture of the recipe, by `picture(p)`: an effect the engine does not have is tried that way.

The engine is built from the released `main` of the rocketfactory beside this checkout, whatever that has open. Moonforge is whole
without it.

## What else was thought of

- **rocketfactory's own editor page in a frame.** It shows an editor for pictures, where what is wanted is each step apart, with its time.
- **The engine in Moonforge's server.** Faster on many cores, but every picture would pass through the network, and the page alone would show
  nothing. It may come for what is too slow in the page.
- **Keeping the engine's state after each step**, to go on from there. It cannot be copied today. A recipe of sixty steps at most, done
  again in well under a second, does without.

## What follows

- The WebAssembly offers rocketfactory's pictures, painting and selecting. Vectors, text and sound are not in it, so they cannot be
  tried here yet. That is made in rocketfactory, not here ([0002](0002-the-newest-of-the-three-it-stands-on.md)).
- A command the engine gains is there in the list and as sliders with nothing written here.
