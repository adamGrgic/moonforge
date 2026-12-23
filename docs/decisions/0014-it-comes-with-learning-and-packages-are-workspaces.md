# 0014: It comes with Learning, and a package beside it is a workspace of its own

## Status

accepted, superseded in part by [0022](0022-the-history-of-mathematics-is-a-workspace-of-its-own.md)

## Date

2026-12-21

## Context

Pluto is to be public, as an editor to learn the building blocks of today's AI and computing. Its first workspace held the courses and
also rocketfactory's labs, which are for trying the parts of an engine and teach nothing. The courses on CUDA were kept in a repository
of their own, because [0001](0001-labs-and-runners.md) and [0011](0011-a-course-is-markdown-and-brings-what-it-needs.md) said Pluto
names no maker. Pluto is a personal project, and its owner wants the courses that name one to come with it.

## Decision

The repository comes with one workspace, **Learning**, and every course in `courses/` is a project of it. A fresh install opens on it.

A course may name the makers of the tools it teaches, and say how their tools are used. Where a tool is not installed, the course
brings a stand-in, as 0011 says. The app's own code still names no company and no tool.

What is not for learning is not in this repository. rocketfactory's labs are a package beside it, `pluto-rocketfactory`. Each course of
a package beside the app (`../pluto-…/courses`) is a workspace of its own, named after the course, unless it says `in:` at its head.
Workspaces stay as they were: anybody can make, rename and delete their own.

This supersedes, in part, 0001's "what needs a maker's own tools has a repository of its own" and 0011's word that one maker's tools
are never named.

## Reasons

- Whoever opens it sees what it is for: lessons, and nothing they have to set aside first.
- A course on one maker's card is learning as much as any other, and its stand-in runs it on every machine.
- A package that is a workspace of its own can be added or left out with no change to the app.

## Alternatives considered

- **Every course of a package in Learning.** rocketfactory's labs would be among the lessons again.
- **rocketfactory's labs as a workspace that ships.** Somebody learning would find an engine's test bench beside the courses.
- **A list in the app of which course goes where.** A package could not be added without a change here.

## Consequences

- A fresh install from the repository alone has Learning and nothing else.
- A part already given by an earlier folder is left out of a later one, with a line that says so. A package may still hold a course
  that came into the app since.
- Whoever had the rocketfactory project in Learning finds it in a workspace of its own, once, with everything made in it. Its labs are
  read from the package, by the ids they had. A course of a package that was given to Learning before, such as one beside the app under
  its earlier name, goes to its own workspace the same way, once.
- The app still runs recipes and draws what rocketfactory makes ([0006](0006-rocketfactory-runs-in-the-page-as-recipes.md)): only the
  labs moved.

## Where it lives

`courses/`, `scripts/courses.mjs` (`--apart`, `in:`), the `pluto` script's build, `src/places.ts`, `src/tree.ts` (a lab by its old id),
`src/course/packs.ts`, `README.md`.
