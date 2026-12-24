# 0035: A cell runs when the learner runs it, and goes on from the cells above

## Status

accepted, at the owner's word. It supersedes in part [0008](0008-a-notebook-is-the-lesson-seen-another-way.md): a result is no longer
worked out again at every change, and a lesson no longer chooses whether its cells go on or begin anew.

## Date

2026-12-23

## Context

Under 0008, every result below a change was worked out again at once, as the learner typed. The owner does not want that: a page that
shows the result of every keystroke is busy, and the learner cannot tell what they asked for from what came by itself.

0008 also let a whole lesson be turned to begin each cell anew, and showed on each cell whether it went on or began anew. That choice
was one more thing to read, and it mattered to how the page worked more than to what was being learnt.

## Decision

On the page, a cell runs when the learner presses Run, or Ctrl+Enter in it, and not as they type. A cell shows no result until it has
been run.

Each cell goes on from the cells above it, by default, for learning's sake: the page is read as one story from the top, even where a
cell does not need what came before it.

The lesson-wide choice between going on and beginning anew is gone, and so is the label on each cell that said which it did. A
lesson's `anew`, where one was kept, is kept as it was, and no longer applied.

## Reasons

- What the learner sees is what they asked for: a result appears because they ran something, and stays until they run it again.
- Typing is not interrupted by results that change under it, and a half-written line is never run.
- A page that always goes on from above is one rule to learn, read the same way in every lesson.

## Alternatives considered

- **Results worked out again at every change, as 0008 had it.** It shows every change, which is what the owner did not want.
- **Keeping the choice to begin each cell anew.** It is a setting few would need, and it made each cell carry a label to say which way
  it went.

## Consequences

- A result below a cell can be older than what stands above it, until the cell is run again. The page has to make clear which cells
  have not been run since a change.
- Nothing in a lesson's files changes: a kept `anew` is read and left alone, so a lesson made before this one still opens.
- Where a cell truly needs a fresh start, the lesson says so in its words. The page no longer offers it.

## Where it lives

`src/notebookview.tsx`, which runs a cell at a press and shows its result; `src/notebook.ts`, which reads a lesson's cells; and
`src/tree.ts`, where a lesson's `anew` is kept.
