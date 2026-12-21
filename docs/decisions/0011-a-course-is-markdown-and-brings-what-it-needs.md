# 0011: A course is Markdown, and brings the language it needs

## Status

accepted, superseded in part by [0014](0014-it-comes-with-learning-and-packages-are-workspaces.md): a course may name the makers of the
tools it teaches, and comes with the app.

## Date

2026-12-20

## Context

There are to be hundreds of lessons, some for the tools of one maker, which Moonforge never names (0001). A lesson that does not work is
worse than none.

## Decision

A course is a folder of Markdown files, each a project of a workspace. A lesson is its words, the program it begins with, what looks at the
answer, and an answer, which the app is never given. They are taken from `courses/`, from `courses` in any folder `moonforge-…` beside this
one, and from the data folder.

A course may bring a language: its name, its colours, and a **stand-in** that runs it where its own tool is not installed. The output always
says which of the two it was.

Whoever has the app already is given a new course once. One that was deleted does not come back.

## Reasons

- A course is added with no change to the app, as 0001 asked of labs.
- `scripts/courses.mjs check` runs every lesson twice: it must not be right as it begins, and must be with its answer.
- With a stand-in, somebody can begin today, and go on with the real tool once it is there.

## Alternatives considered

- **Lessons in TypeScript**, as the first ones are. Fine for a dozen, and nobody else could add one.
- **Waiting for the real tools.** Some are gigabytes, and need one maker's card.

## Consequences

- A stand-in says what is right, and nothing of how fast.
- What a page runs is played in a browser and not by the script.

## Where it lives

`courses/`, `scripts/courses.mjs`, `src/course/packs.ts`.
