# 0022: The history of mathematics is a workspace of its own

## Status

accepted

## Date

2026-12-22

## Context

Every course in `courses/` was a project of Learning (decision 0014). The history of mathematics was asked to stand apart: it is a
story of the subject told through problems, where the others each teach one subject's tools.

## Decision

The history of mathematics comes in a workspace of its own, named as the course is, *A history of mathematics*, as a course of a
package is. Its parts say so by `in: history | A history of mathematics`. Whoever had it in Learning has it moved to its own
workspace once, as it starts, with all they made in it and the names they gave it. What they do with it after stays so.

## Reasons

- It is found by itself, and Learning keeps the courses that teach a subject's tools.
- The move is the one rocketfactory and a package's courses already have, so nothing new is written to carry it.
- The workspace is named as the course, as each workspace of one course is named.

## Alternatives considered

- **Leaving it in Learning.** It is asked to be apart.
- **A shorter name, "History of mathematics".** It would differ from the course's own name, which every other workspace of one
  course keeps.

## Consequences

- 0014 holds in part: the repository comes with Learning and this one workspace beside it.
- The move is not done where somebody has a workspace of that name already, or once it has been done.

## Where it lives

`courses/9-history/` (its `in:` lines), `src/places.ts` (`movesOf`, `ownSpace`), `src/places.test.ts`, `README.md`.
