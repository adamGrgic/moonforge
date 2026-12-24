# 0008: a notebook is the lesson, seen another way

- Status: accepted, superseded in part by [0035](0035-a-cell-runs-when-it-is-run-and-goes-on-from-those-above.md): a cell runs
  when the learner runs it, and every cell goes on from those above, with no choice to begin anew.
- Date: 2026-12-19

## Context

Words and code are to be read as one page from top to bottom, each piece of code run where it stands with its result under it.

## Decision

A notebook is no new kind of component. It is a panel that shows the folder of what is open: its lesson's text, in which every block
marked `asm`, `glsl` or `rf` runs where it stands, and the folder's files among them. A block marked `file` says where a file is seen;
one that is named nowhere is at the end. What is written in the notebook is written in the lesson and in the files.

A piece **goes on** from the ones above it: registers, memory and data by name for assembly, the layers and the picture for a recipe,
and for a shader the picture above it. One that says `anew` does not. The whole notebook can be turned to begin each piece anew, and a
piece can then say `on`.

Nothing has to be run. Every result below a change is worked out again at once, so none is ever older than what stands above it.

## What else was thought of

- **A file of its own for notebooks.** The same words and the same code would be kept twice, and one would fall behind.
- **A Run on every piece, in whatever order.** It is what notebooks are known for, and why two people get two results from one page. It
  is worth it where a piece takes minutes. Ours take milliseconds.

## What follows

- A piece of assembly has its own labels, and cannot jump into another piece.
- All shaders of a page are drawn by one graphics device, and all recipes by one worker, so a page may have many.
