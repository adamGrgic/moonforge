# 0001: Labs and runners, and no tool named in the core

## Status

accepted, superseded in part by [0014](0014-it-comes-with-learning-and-packages-are-workspaces.md): a course may name the makers of the
tools it teaches, and comes with the app.

## Date

2026-12-19

## Context

Moonforge is to cover assembly, GPUs, AI, maths, simulations and ordinary code, and some of that needs the tools of one
company or a large program of somebody else's.

## Decision

A lab is a folder: a lesson, code to start from, tests and a view. A runner is what runs a lab's code, and is a package of its
own. Moonforge knows labs and runners, and names no company and no tool. What needs a maker's own tools has a repository of
its own.

## Reasons

- One shape for every subject: whoever has used one lab knows how to use the next.
- Anybody can write a lab with no change to Moonforge.
- Nobody has to install a large tool for a lab that does not need it.

## Alternatives considered

- **Support for each tool built in.** Every reader would carry all of them, and the core would change with each.
- **Labs as notebooks.** They need a server and a language behind them, and cannot go back a step.

## Consequences

- What a runner may answer has to be settled early: text, a picture, a table, numbers over time, or an error at its line.
- A check has to hold the core to naming no tool.

## Where it lives

`AGENTS.md`, and `docs/plan.md` under *The runners*. The check comes with the first code.
