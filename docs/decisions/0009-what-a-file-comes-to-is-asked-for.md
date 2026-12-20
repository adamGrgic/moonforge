# 0009: what a file comes to is asked for, and every run of it can be gone back to

- Status: accepted
- Date: 2026-12-19

## Context

A file comes to something as it runs: a picture, a table, a chart, a page. Choosing a file used to open all of it, and choosing another
closed it again. And whoever changes something again and again wants to see what the last change did.

## Decision

Choosing a file opens that file. **Nothing else opens, and nothing that is open closes.** What the file comes to stands under it in the
tree and in the Artifacts widget, by its type, and is opened by whoever wants to see it.

An output is live: it is what the file comes to now. One that is **kept** is a component of the project, as it was then, under its file.

Every code that ran is noted as a **run** by itself, once it has been left alone for a moment. Any of them can be set against now: two
pictures side by side or as their difference, two tables or charts as one. A run keeps its code, the time each step took and which build
of the engine did it, and no picture: the same code makes the same picture again.

## What else was thought of

- **A picture kept with every run.** It would show what another build of the engine drew, and take a megabyte a run. Keep does that for
  the few that matter. Doing it for each build of the engine is worth another look once the engine changes every day.
- **Closing what another file had opened.** It kept the window tidy, and took away what somebody was looking at.

## What follows

- A time is of one try. A few milliseconds either way say nothing; a measure worth deciding by takes many, and is not this.
