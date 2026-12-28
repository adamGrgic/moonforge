# 0015: What ships and what a person changed are two layers, merged a lesson at a time

## Status

accepted

Since 2026-12-28, one thing in a program both changed is taken all the same: the lines that say what it is run with, where the person's still
stand as they shipped. They belong to what the lesson has to print, and a right answer was refused without them
([languages.md](../languages.md#how-a-lesson-is-held-today), `src/runlines.ts`).

## Date

2026-12-21

## Context

Learning ships with Pluto and keeps changing, and so do the workspaces of packages beside it
([0014](0014-it-comes-with-learning-and-packages-are-workspaces.md)). A person changes them too: they edit a lesson's words and
code, rename lessons, move and delete them. Before this, a part's tree was written whole at the first change, so a newer lesson
never reached it. A lesson whose words had been edited kept them, and nothing said that a newer version was there.

## Decision

What ships is a layer of its own, read as it comes. What a person changed of a lesson is a second layer, keyed to the lesson's id:
its words, its code, its name, its file's name, its place, or its removal. Their answers and their own files stay where they were.

Every course, part and lesson has an id that never changes. A lesson's id is its part and the name of its file. A course that
renames the file says the id the lesson had (`start new.py id=dsa1-pairs`). A person's tree refers to ids, never to positions.

For each part, the version of each lesson a person last took is recorded (`moonforge.taken`, beside the part's tree). The names of
the courses and parts that ship are recorded once (`moonforge.shipped`). When a newer version arrives, each field of each lesson is
merged three ways:

- Changed only in the newer version: taken, and nothing is said.
- Changed only by the person: theirs stays.
- Changed by both: theirs stays. The lesson is marked *update* in Projects and says an update is available, with Compare, Keep
  mine and Take theirs. Until they choose, it says so at every start.
- New in the newer version: it comes where it ships, marked *new* until it is opened. Nothing of theirs moves.
- Gone from the newer version: it goes if they never changed it. If they did, it stays as they left it, marked *no longer shipped*.

A place is merged by order. The lessons that keep the same order in two versions stand still, and the others are the ones moved.
The names of courses and parts are merged the same way. A whole part that ships no longer goes if nothing of theirs is in it.

Only a part that ships is merged: one whose lessons are those of its own id, or the first part, of the labs. A person's own parts and
workspaces, and any copy of one that ships, have ids of their own and are never touched.

The first start on this change takes what ships then as what was taken. Nothing a person has is marked, moved or lost. The app's id,
`moonforge`, and every key kept before stay as they were.

## Reasons

- An update reaches everybody, and nothing they made is overwritten without their choice.
- A person's change never hides an update with nothing said.
- A field at a time keeps most changes quiet: a renamed lesson whose words were edited still takes its new name.
- Packages beside the app get the same treatment with no change here, as 0014 asked.

## Alternatives considered

- **Overwrite with every update.** What a person wrote would be lost.
- **Never update what a person touched.** That was how it was. Updates were lost without a word.
- **A merge of the words line by line.** A lesson is short, and a person reads both sides and chooses faster than they would mend a
  merge of two texts.
- **Positions in place of ids.** A lesson put in or taken out upstream would shift every position after it.

## Consequences

- A lesson that moves from one part to another upstream is gone from the first and new in the second, since each part is merged alone.
- Whether a part that ships no longer has anything of theirs is read from its tree and whether anything in it was opened. What was said
  in its conversation is kept by its agent's Mythwright, so a part where anything was opened is kept, marked.
- Where the courses could not be read, nothing is taken as no longer shipped.
- A lesson missing from a tree written before this change stays missing, as it was: it cannot be told apart from one they deleted.

## Where it lives

`src/updates.ts` (the merge, pure), `src/tree.ts` (a part's layers and what was taken), `src/places.ts` (names, and parts that ship no
longer), `src/panels.tsx` (the update, Compare, Keep mine and Take theirs), `src/projects.tsx` (the marks), `scripts/courses.mjs` (`id=`),
`src/course/packs.ts`.
