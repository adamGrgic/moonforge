# 0010: Programs are run by Mythwright, or by the page itself

## Status

accepted, superseded in part by [0023](0023-it-carries-a-mythwright-of-its-own.md): the Mythwright that runs programs is the one
Moonforge carries, and needs none installed.

## Date

2026-12-20

## Context

Algorithms, machine learning and most other subjects need ordinary languages. They have to run somewhere that cannot harm the computer
they run on.

## Decision

A program is a kind of file, and the ending of its name says its language. Mythwright runs it, with its own package for blocks of code:
behind a wall, with no network, and held to a time. Whoever is here is asked once. A program in WGSL is run by the page on the graphics
card, and asks nobody, since it can reach nothing.

A program draws by printing. A line that begins with `@line`, `@dot`, `@bars`, `@grid` or `@step` is drawn, and any other is words.

## Reasons

- Mythwright had all of it: the wall, the limits, and a line for each language.
- A printed line works in every language, with nothing to bring in.
- A picture printed several times is gone through step by step, with the play bar the assembly has.

## Alternatives considered

- **Python built for the browser.** A large download, and only one language.
- **A library for drawing.** One for each language, and each a thing to learn.

## Consequences

- Programs need the app's server. The page alone runs assembly, shaders, recipes and WGSL.
- What is not on the computer cannot be used: there is no package from outside.

## Where it lives

`src/program.ts`, `src/programs.ts`, `src/compute.ts` and `server/src/agent.rs`.
