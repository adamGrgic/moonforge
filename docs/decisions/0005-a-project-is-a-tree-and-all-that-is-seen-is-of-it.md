# 0005: A project is a tree of components, and all that is seen is one of them

## Status

accepted

## Date

2026-12-19

## Context

The editor showed three labs written into it. A project had its own code for each, and what else was on the screen belonged to
nothing.

## Decision

A project is a tree of components: folders, lessons, assembly, shaders, simulations and its conversation. Every panel shows a
component, or what one comes to as it runs: the registers are of the assembly that is open, the picture of the shader. The labs
are folders a project begins with.

## Reasons

- Whatever is on the screen can be found, named, copied, moved and deleted in one place.
- What an agent makes stays, since it is put into the project as it is first opened.
- An agent is told the project as the same tree, and opens things by the same ids.

## Alternatives considered

- **Files in a folder and nothing more.** A lesson and a conversation are no files a person edits.
- **A list of labs with files beside it.** Two ways to find things, and the labs stay special.

## Consequences

- A new kind of thing to see is a new kind of component first, and a panel second.
- A component's id never changes, and names what is kept of it.
- A file in a lab's folder has that lab's lesson and its check; one elsewhere has none.

## Where it lives

`src/tree.ts` and its tests, `src/bench.ts`, which says what of it is open, and `src/projects.tsx`, which draws it.
