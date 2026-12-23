# 0027: A simulation that steps is written to moonglass's contract, and played by its Simulation template

## Status

proposed

## Date

2026-12-23

## Context

The agent made a simulation as one page of its own: a canvas, controls named by `simControls`, and Moonforge holding its frames, timers
and clock from outside (`src/clock.ts`). That plays, pauses, steps on and changes speed, but it cannot step back, has no seed, and a run
cannot be played again the same. moonglass has a contract for a model (`core/simulation.ts`, its decisions 0121 and 0124): `meta`,
`init(params, seed)`, `step(state)` and `measures(state)`, pure and seeded, with a stage that only draws a state. Its Simulation template
plays one with a step back, a seed, start again, speed, the parameters and the measures charted, and checks it first in sentences. The owner
asked on 2026-12-23 to have them, since they are free.

## Decision

- **A second kind of page the agent makes.** One `.html` file whose script calls `simContract({ model, stage }, options)` is a
  simulation of the contract. It is kept, attached and shown as any page is, in the same frame of no origin with nothing fetched.
- **moonglass plays it.** It is shown in `player.html` (`src/player/`, built by `panel.mjs page`), with a stub and the page's own scripts
  put ahead of the player's (`src/contract.ts`). The player mounts the Simulation template with the model, the stage and the options the
  page gave, in the app's look, its word Moonforge's, and plays it as it opens.
- **What breaks the contract does not play.** The model is checked by the kit's `modelProblems`, the stage by `stageProblems` and the
  options by `paramsOf`; a script that failed, or never called `simContract`, is refused too. The sentences are shown in the frame and
  told to the app, whose screen tells the agent. The kit's sample is never played in its place.
- **The agent does what the person does** (0018). The `sim` act takes `do=back`, `seed=N` and `at=N`, and `set=NAME value=…` sets a
  parameter of the model. The app's own Simulation: one step back has Alt+Shift+Z. All are asked of the template through moonglass's
  protocol of a simulation in a frame, which gained `back`, `seed`, `set` and the run said beside the state for it (moonglass 0.274.0).
- **The agent is told the contract first** for anything that steps: a process, an algorithm, physics. A plain page stays for what is
  only a picture, or does not go step by step.

## Reasons

- A step back and a seed that replays are what a learner needs to look at what happened, and the contract makes them exact.
- The player is the kit's: Moonforge writes the glue, a stub and a page, and nothing of a player of its own (0002).
- A refusal said in the kit's own sentence is one the agent can act on, where a page that breaks shows nothing.

## Alternatives considered

- **A `.sim.js` file.** Plainer for the agent, but the server takes only `.html` and `.md` as what the agent makes, and a page needs no
  change there.
- **The template in the app's own page, the model in the frame.** The template asks the model at once, step by step; across a frame each
  step would wait for a message.
- **The kit's sample played where a model is refused.** That is the template's way for a prototype; here it would show a car park to
  somebody who asked for something else.
- **A player bundled into every page as the build writes it.** The player is one page fetched once from beside the app, and only
  pages of the contract carry it.

## Consequences

- A page of the contract carries the player, about 800 KB, each time it is shown.
- A page is a simulation of the contract where its text says `simContract(`: a plain page should not use that name.
- In a pane narrower than 900 pixels the parameters are a tab beside the measures, under the stage; the layout is chosen as it opens.
- Each model runs in the page as it is written, held by the frame alone: a step that never ends stops the page as before.

## Where it lives

`src/contract.ts` and `src/contract.test.ts`, `src/player/` (with `balls.html`, the example the tests play), `src/played.tsx`,
`src/driving.ts`, `src/level.ts`, `src/main.tsx` (`shownAs`), `src/ask/helper.ts` (the agent's words), `./moonforge build`; moonglass's
`core/simbridge.ts`, `core/simplayed.ts` and `templates/simulation/index.tsx`.
