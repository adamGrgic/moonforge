# 0002: Lean on the three it stands on, at their newest

## Status

accepted

## Date

2026-12-19

## Context

Moonforge stands on moonglass (what is seen), Mythwright (what is kept, who may do what, channels and agents) and
rocketfactory (what is computed). All three change often.

## Decision

Moonforge uses what the three have wherever it fits, and writes only what none of them has. A gap that belongs to one of them
is filled there. It follows the newest released version of each and says which it was last checked with. A new version is
tried on a copy first. It is taken by itself where every test passes and nothing looks different, and is shown to a person
where something does.

What is there to begin with:

- **moonglass**: the dock and its panels, the code view with the line being run marked, simulations that step back, charts,
  grids of cells, lessons drawn from Markdown, keys for everything, and a shader on the browser's GPU.
- **Mythwright**: pages, tables, channels, agents, and running code behind a wall.
- **rocketfactory**: its GPU work, and its parts built for the browser.

## Reasons

- What is made once for every application is looked after once.
- A gap filled where it belongs helps every other application too.
- Small steps to a new version are easier than one large one.

## Alternatives considered

- **Parts of its own.** Faster on the first day, and then two of everything to keep.
- **Holding to one version until somebody moves it.** The distance grows until moving is a project.
- **Following their unfinished work.** A lesson would break for reasons that have nothing to do with it.

## Consequences

- Some work for Moonforge is done in another repository first.
- Every lab needs tests, since they are what says a new version is safe.
- Going back to the version before is always one step.

## Where it lives

`AGENTS.md`, its first rule. The versions and the trial of a new one come with the first code.
