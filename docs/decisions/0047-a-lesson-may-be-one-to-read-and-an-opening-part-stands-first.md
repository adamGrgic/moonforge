# 0047: A lesson may be one to read, and a part that opens a course stands first, with no number

## Status

accepted

## Date

2026-12-28

## Context

Linear algebra was to open with a short introduction: what it is, where it came from, and a few things to play with. Nothing in it is an
exercise. Three things stood in the way. Every lesson had to have a program, and took its id from it. A new part went to the end of its
project for whoever had the course, and a part before *1 · Vectors* would have made that one 2. And a simulation in a lesson had its numbers
as boxes, behind a tab, and stopped as soon as one was changed.

## Decision

- **A lesson is one to read where it says so**: a line `<!-- read: la0-what -->` right under its title, which gives its id. It has words and
  what they show. The course check refuses in it a program, an example, tests, `expect`, a hint, an answer, `done`, and a "Try it.", "Then."
  or "Further." line. A lesson with neither the line nor a program is refused as before.
- **Its reader sees no code, no file, no Run and no Check my answer.** At its foot stands one button, Next lesson, or Next part after the last.
- **It is done once its reader goes on from it**, by that button or by Alt+N, which is the same command. Opening it, scrolling it and leaving
  it by the index mark nothing. Check my answer, and the agent's `check`, say that there is nothing to check.
- **A part opens its course where it ships first, has no number, and stands before one numbered 1.** It is not counted: the part after it is 1.
  Whoever has the course is given it before the first part that ships after it, marked new. Any other new part goes to the end, as before.
- **Names go by the same rule.** Such a first name is right as it is, and Tidy names offers nothing for it.
- **Somebody who put the course's lessons in a part of their own** is offered the opening's there
  ([0041](0041-a-new-lesson-is-offered-where-the-person-put-its-course.md)): the part that holds most of the whole course is the one.
- **A simulation written `sim gadget` has its controls right under its stage**, and goes on playing as one is moved. It has no
  program's frame round it, so that its picture and all its controls are in sight at once. Every other simulation is as it was.

## Reasons

- The line says what the lesson is, so the check stays as strict as it was for every other.
- An introduction that stands last is none, and one that renumbers the course changes what people know their parts by.
- A thing to play with has to answer the hand at once, and to be seen as it does.

## Alternatives considered

- **A small program that is only run.** A file, a Run button and a cell that nobody needs, in a lesson that promises nothing to do.
- **To let any lesson have no program.** One whose program was forgotten would pass.
- **To number the opening 1.** Every other part would be renamed.
- **To count only the parts that have a number.** Where somebody took the number off a part, two would get the same one.
- **To change the player for every simulation.** The others are watched and stepped more than played with, and are as people know them.
- **Controls of the app's own.** The kit has sliders and choices, and the app draws them already for a page the agent makes (`Playing`). The
  kit's panel shows a control's name and not what it says, so that is said in a line for each, under them.

## Consequences

- A lesson may have no file. What reads a lesson as it ships asks its kind first: `lesson` is one to read.
- A gadget's player stops at a change, as the kit's does. The page asks it to go on in the same breath, if it was playing or had come to its end.
- An opening whose course has only parts of a person's own beside it stands last there: there is nothing that ships to stand before.

## Where it lives

`scripts/courses.mjs` (the line, and the check), `src/course/packs.ts`, `src/labs.ts` (`ReadLab`), `src/updates.ts` (`piecesOf`),
`src/bench.ts` (`toRead`), `src/pageindex.ts` (`doneByReading`), `src/notebookview.tsx` (the button), `src/names.ts` (`opens`),
`src/places.ts` (`openingsOf`), `src/visuals.ts`, `src/visualsview.tsx`, `src/playing.ts` and `src/player/main.tsx` (the gadget),
`courses/10-linalg/00-opening.md`, `src/introduction.test.ts` and `scripts/opening.test.mjs`.
