# 0034: No part is called First steps: the first lessons are numbered in their project's series

## Status

proposed. It supersedes in part [0024](0024-a-course-may-join-a-project-as-one-part.md): the two lessons that draw are GPUs' first two
parts, and not one part called 1 · First steps.

## Date

2026-12-23

## Context

A fresh start opened GPUs on a part called 1 · First steps, which held 1 · A picture from a few lines and 2 · The moon on the water,
and went on with 2 · What a GPU is. The owner asked for no First steps anywhere in the index: just the numbered lessons, in that place.
Installs from before 0024 still have Assembly's first part, First steps, holding all four first lessons.

## Decision

Each of the two lessons that draw is a part of GPUs that is the lesson, as Assembly's first lessons are: 1 · A picture from a few lines
and 2 · The moon on the water, then 3 · What a GPU is and the rest. A part's id is its lesson's, `dots` and `moon`.

An install with a part that ships still called First steps, holding nothing but what shipped, has it give way to its lessons once, as
it starts (`series` among what came). Each lesson becomes the part of its id in the project it ships in: in the place of First steps, or
before the first part that ships after it. What was written in it, its runs, which answers were right, whether it was open and its line
among the lessons done go with it. A part that ships, still numbered by its old place, is numbered by its new one.

A part called First steps that somebody renamed, or put anything of their own in, is left as it is, with all of it. So is one whose
lessons would go to a project they deleted.

## Reasons

- The index reads as one series of numbered lessons, as the owner asked, and as the convention says (0016).
- A part that is one lesson is what the tree and the index hold today, for Assembly: nothing new is drawn.
- Ids that never change keep the promise of 0011 and 0015: what was kept by a lesson's id is found by it in its new part.
- Whoever arranged their own keeps what they arranged, as 0024 says.

## Alternatives considered

- **A part shown open, its lessons drawn at the project's level.** Nothing would be carried, but its name would still be said in the
  page's head, the agent's screen and the Move menu, and the tree and the index would draw a part in a new way.
- **Keeping the old part as the first lesson's.** Two ids for one lesson that ships, one for a fresh install and one for an old one.
- **Renaming First steps.** A part would still hold lessons that stand among the project's parts.

## Consequences

- A fresh install has no part called First steps. GPUs has nine parts of its own, and Parallel patterns is the tenth.
- An old install's First steps that changed loses no lesson, no file and no mark of a lesson done. The part's conversation is not
  carried: what was asked in it stays in its channel in the app's Mythwright.
- rocketfactory's package keeps its one part, First steps: a course's lessons cannot be parts of their own yet, and its name is the
  package's (`ENGINE` in `src/places.ts` follows it).
- The part of the two, `pictures`, is still read for whoever kept it.

## Where it lives

`src/places.ts` (`LESSONS`, `SINCE`, `ONE_SERIES`, `unfolded`, `carry`), `src/tree.ts` (`SETS`, `BARE`, `shippedIds`), the parts of
`courses/0-gpus`, and `src/places.test.ts`.
