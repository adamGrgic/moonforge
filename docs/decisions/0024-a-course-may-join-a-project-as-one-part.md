# 0024: A course may join a project as one part, and the first lessons are parts of their own

## Status

proposed. It supersedes in part [0012](0012-a-workspace-holds-projects-and-a-project-its-parts.md) and
[0014](0014-it-comes-with-learning-and-packages-are-workspaces.md): a course is a project of Learning unless it joins one. It supersedes
in part [0015](0015-what-ships-and-what-a-person-changed-are-two-layers.md): a newer number alone in a name is not taken.

Superseded in part by [0034](0034-no-part-is-called-first-steps.md) (proposed): the two lessons that draw are GPUs' first two parts,
each the lesson, and not one part called First steps.

## Date

2026-12-23

## Context

Every course in `courses/` was a project of Learning, 29 of them. The owner regrouped their own Learning by hand into 15 projects: eight
short courses became one part each of the project they belong to, and eight more became two new projects, Building with AI and Running
models. They asked that a new person start with the same 15.

Looking at a fresh start, they also asked that Assembly begin with its lessons and not with a part called First steps, and that the two
lessons that draw a picture go to GPUs. A fresh start opened a shader and the Picture beside the first assembly lesson.

## Decision

A course may say `joins: prob | Probability and statistics` at the head of each of its files. It is then one part of that project,
named after the course and numbered after the parts before it. A course of one part is one part holding its lessons. A course of several
parts is one part whose old parts are numbered folders, in their order. A project that no course of its own makes, such as Building with
AI, is made of the courses that join it, in the order of their folders.

Folders are packed in the order of their names, numbers as numbers, and a project stands where its first course does. Linear algebra's
folder and Running models' three were renamed for that order.

A joined part's id is the course's, and its lessons keep their ids. It says the parts it was made of (`was`). Whoever was given any of
them is not given it, and a part they still have of one finds its lessons by its own id and is merged as before.

Assembly's first lessons, loop and list, are its first parts, each part the lesson, with no folder. The two that draw are GPUs' first
part, 1 · First steps, before 2 · What a GPU is. Whoever has the first part keeps them in it and is not given them again. A fresh start
opens the first lesson's code, its Lesson and Registers and memory, and no shader.

A number is a place in a person's own series. A newer name that differs from the one taken by its number alone is not taken. A part
given later is numbered by its place among theirs.

## Reasons

- The 15 are what the owner arranged and asked to ship. A short course reads better as a part of its subject than as a project of one part.
- `joins:` is one line in the files a course already has, and a course stays a folder of Markdown.
- Ids that never change, and `was`, keep the promise of 0011 and 0015: nobody gets a second copy, and nothing they deleted comes back.
- Nothing a person arranged is moved. Their arrangement is theirs, as 0015 says of a lesson's place.

## Alternatives considered

- **A list in the app of which course goes where.** 0014 turned it down: a course could not be added without a change to the app.
- **A file in `courses/` that lists the projects and their order.** Readable, but a second place to keep in step with the folders.
- **Offering the regroup, once, to an install with the old layout.** It moves what a person arranged, it would need a dialog of its own,
  and the acts that regroup by hand are there already (`./moonforge do part`, `move`, `remove`).
- **Folding the courses into the parts of the target as they are, each old part a part.** Prompt injection would be three parts of
  Building with AI among fifteen, and the course's name would be lost.
- **Moving the two drawing lessons into 1 · What a GPU is.** Its lessons would be numbered again, and whoever has that part would be given
  them a second time, beside the copy in their first part.

## Consequences

- A fresh install has the 15 projects of Learning, in their order, and A history of mathematics beside it.
- An install with the old layout keeps it: each course a project, each part merged as it ships under the id it had.
- An install regrouped by hand keeps what they made, and is given none of the joined parts.
- A part they made by hand of a course's lessons is their own (0015): it is not merged with what ships later. Updates to those lessons reach
  only the parts that ship.
- A lesson that a course adds later, to a course that joined a project, reaches whoever has the joined part, and also whoever has the old
  part it is in.
- Whoever began before this and lacks a course that joins a project, because they were never given its parts, is not given it now.
- A course that joins another must come after that project's own course in the order of folders, or packing says so.

## Where it lives

`courses/` (each `joins:` line, and the renamed folders), `scripts/courses.mjs` (`joins:`, `packed`), `src/course/packs.ts` (`was`,
`group`), `src/places.ts` (`given`, `LESSONS`, `placed`, the number of a name), `src/tree.ts` (`teach`, `PICTURES`, a part that is one
lesson), `src/updates.ts` (groups, a lesson with no folder), `src/bench.ts` (the lesson a part is), `src/info.ts` (what opens first).
