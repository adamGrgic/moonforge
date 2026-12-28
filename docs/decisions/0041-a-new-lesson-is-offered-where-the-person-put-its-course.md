# 0041: A new lesson of a course is offered in the part of a person's own where the course stands, and goes in at a press

## Status

accepted

## Date

2026-12-27

## Context

A course is given to a person once, as a part. New lessons of it come to that part by themselves, marked new. Somebody who moved its lessons
into a part of their own, and deleted the one they came in, has no part left for a new lesson to come to, and was told nothing.
[0040](0040-a-lesson-is-brought-up-where-the-person-put-it.md) brings the lessons that stand there up to date, and says at its end:
"no lesson is added to a part of their own".

This supersedes 0040 in part, in that one clause. All else in it holds.

## Decision

- **No lesson is added to a part of a person's own unasked. One is offered there, and goes in at a press.**
- **The offer is one quiet line at the end of the part**: "5 new lessons in Numbers on a machine". It is no lesson: it has no mark, counts in
  none, has no menu, and is not dragged or renamed. A press lists the lessons by name, with **Put them in** and **Not now**. Closed with
  neither, it stays.
- **It is in the part of their own that holds most of the course's lessons**, the first of these where two hold as many, and nowhere if none
  holds any. Where the part the course came in is still there, new lessons come to that and nothing is offered.
- **Put them in** puts each after the nearest lesson before it in the course that stands there, or last. It is numbered on from that one where
  the lessons there are numbered, and marked new. A lesson after it whose number it took is numbered on, unless the person gave its name.
  Where the course's lessons stand in the folder they ship in, those of another folder come in that one, beside it. Undo takes all of it
  back, and the line is there again.
- **Not now** takes the line away for these lessons for good. They are still to be had from the menu of that part, "New lessons…", and nowhere
  louder. A lesson that ships later is offered alone.
- **A lesson they took away is never offered.** Which lessons they were given is written down (`moonforge.lessons.had`) as the app starts:
  those that stand anywhere, and those any part ever took, also a part that is gone since. A lesson that took another's place is that one
  still.
- **The first time, the digests of 0040 say it too**: a lesson they name that stands nowhere was taken away. Of a course that neither they
  nor any part says anything of, all that ships that day counts as given.
- **The agent can do both** (`offer`), and is told what is offered and what was left.

## Reasons

- Whoever arranged a course themselves wants its new lessons as much as anybody, and wants to say where things go.
- The end of the part is where they would look for more, and it is in nobody's way.
- An offer that comes back after Not now is a nag, and one of a lesson they deleted says that the app did not listen.

## Alternatives considered

- **A notice as the app starts.** It is in the way of somebody who came to do a lesson.
- **The new lessons as a part beside theirs.** That puts them in unasked.
- **To make the digests again at every release.** They would then name the new lessons too, and none would ever be offered.
- **To number the new lessons and leave all others.** Two lessons beside each other would have one number, by the app's own doing.

## Consequences

- A lesson that shipped before the digests were made, and that the person never had since they had arranged the course by then, is not
  offered: nothing tells it from one they took away.
- A course of a package beside the app has no digests. What was given of it is known by what its part took, which stays kept after the part
  is deleted.
- Lessons that a person moved into another part that ships are not counted: nothing is offered there.
- `node scripts/ownparts.mjs <folder of data>` says which lessons would be offered, and in which part, by their ids.

## Where it lives

`src/places.ts` (`noteGiven`, `newLessons`, `settleNew`), `src/progress.ts` (the two lists), `src/newlessons.ts` (the line, and putting them
in), `src/newlessonsview.tsx` (the list), `src/tree.ts` (`putLesson`), `src/changing.ts` (the act), `scripts/ownparts.mjs` (the count),
`src/newlessons.test.ts` and `scripts/offered.test.mjs` (every real course).
