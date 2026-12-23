# 0033: The factory is a workspace of its own, whose lessons build the AI that runs it

## Status

proposed. The owner has not committed to it. It is a later workspace, a package beside the app, and is not shipped.

## Date

2026-12-23

## Context

The owner asked on 2026-12-23 for a factory a learner builds. It is to be flat and seen from above, and is no open world. A car
factory comes by default, and the learner's agent may set up another from their words, with primitives that make that easy. The first
form of the idea (card moonforge-67) put the factory around every lesson of Learning, each course idea a part of it.

The same day the owner set the scope again. The factory is a workspace of its own, beside Learning, as Road to NVIDIA and rocketfactory
are. It is not shipped today. It may come later, perhaps as a default workspace. Its framing is literal, not a metaphor: its lessons
build the AI that runs the factory. That means a model that reads the work orders, an inspection station's evals, a robot arm learning
by trial, the compute room and a floor assistant. Learning stays as it is.

Motorworks, an earlier car-factory simulator an agent built on moonglass, showed what costs most. A 3D viewport took over a third of its
work, and its renderer asked for frames while paused. Its plain-data core was the easiest part.

## Decision

- **A package, `moonforge-factory`, beside the app, is the workspace Factory** ([0014](0014-it-comes-with-learning-and-packages-are-workspaces.md)).
  It holds five projects: Work orders, Inspection, A robot arm, Compute and A floor assistant. It also holds the roles
  (`hall/roles.json`) and the car factory (`hall/car.json`).
- **Each lesson builds one working piece of the factory's AI.** A lesson passed lights its step in the hall. Each project is an area,
  and each part a machine. A lesson links to the Learning lessons it leans on by their ids, and never teaches them again.
- **A factory is one checked JSON file**, of the package or written by the agent. It holds the line's stations, the materials, the
  products with their options, the faults and the factory's own words. It names, and gives a look to, every area and step the roles
  define. It holds no figures and no code. `hallProblems` refuses what does not fit, in sentences that name the place and what would fit.
- **The hall is a flat 2D view of Moonforge's own**, in the app's dark, square look. Where things stand is laid out by Moonforge. It is a
  model on moonglass's contract ([0027](0027-a-simulation-that-steps-is-written-to-moonglass-s-contract.md)), played by its Simulation
  template, and drawn only when something changes. Continue goes to the next lesson's machine and opens its notebook.
- **The first minutes** offer *Build a car factory*, and, where an agent is connected, *Tell your agent what you'd like to make*. The
  agent has acts for the hall (`hall.check`, `hall.set`, `hall.car`, `hall.go`, `hall.show`), as every command has
  ([0018](0018-the-agent-does-what-the-person-does.md)).
- **A record of the lessons passed** (`moonforge.passed`) is written by a right Check or by Done, and only in a workspace with a hall. It
  is keyed by the lesson's id, so it rides updates ([0015](0015-what-ships-and-what-a-person-changed-are-two-layers.md)) and survives a
  new factory file.
- **Learning is not touched.** Its lessons get no factory words, and nothing of its progress is recorded.

The design in full is [docs/factory.md](../factory.md).

## Reasons

- Building the AI that runs a factory is a real use of what Learning teaches. It does not dress Learning's lessons in a picture they do
  not need.
- A workspace of its own can be tried and left out with no change to Learning, and shipped later as the history of mathematics was
  ([0022](0022-the-history-of-mathematics-is-a-workspace-of-its-own.md)).
- A file of names and looks, with no figures and no code, is easy for an agent to write and cannot make a factory that does not run.
  Every refusal is a sentence the agent can act on.
- The app knows that a workspace may have a hall, and nothing of cars or roles. What a factory is stays in the package's data.
- A flat canvas drawn on change avoids what cost Motorworks most, and costs nothing at rest.
- Steps that are roles, not names, let a learner change factories and keep every lesson they passed.

## Alternatives considered

- **The factory around every lesson of Learning**, each course idea a role in it. This was the first form of the card. The owner set it
  aside: it is a metaphor, and it would track and annotate lessons that are fine as they are.
- **Lessons that build the line itself**, its press and its welding. The line is not AI. It is given by the file, and the lessons build
  what runs it.
- **TOML or Markdown for the file.** TOML would need a parser, which means an outside package or code of our own. Markdown is loose for
  a file an agent must get exactly right. The page reads JSON with nothing added.
- **Figures in the file**, such as cycle times and rates. Motorworks needed its figures tuned before its line made enough cars. With the
  figures in the model, no file can starve the line.
- **The agent placing machines.** A layout made by Moonforge cannot be bad, and the agent has less to get right.
- **A 3D view, or a view at an angle.** It costs far more to build, as Motorworks showed, and the owner asked for flat.
- **A gate**, where a lesson opens only once the one before is passed. The hall shows how far somebody has come, and never stands in
  front of a lesson.

## Consequences

- Nothing ships until the owner decides to. The first version, when built, is two areas (Work orders and Inspection) of four lessons
  each. The other three areas are drawn as outlines.
- The notebook (moonforge-64) is asked for two places, one in its head and one in its foot, where a factory lesson shows its step and
  what passing it did.
- moonglass is asked, in general words, for a 2D stage that says what is under the pointer. Until then the hall's stage is mounted.
- The build carries a package's `hall/` folder beside its courses. `courses.mjs check` learns the `hall` and `learn` fences and the
  factory's braces, and runs a factory lesson against both of the package's files.
- Shipping it later as a default workspace takes a decision that supersedes this one's "not shipped". That decision also says which
  workspace a fresh install opens on.
- A car file the person changed is their own, and takes no later change of the package's in the first version.

## Where it lives

Nothing yet. When built: `../moonforge-factory` (`courses/`, `hall/`), `src/hall/file.ts`, `src/hall/lay.ts`, `src/hall/model.ts`,
the hall's panel and stage, `src/passed.ts`, `src/level.ts`, `src/ask/helper.ts`, `scripts/courses.mjs`, `scripts/do.mjs` and the
`moonforge` script's build. The design is `docs/factory.md`.
