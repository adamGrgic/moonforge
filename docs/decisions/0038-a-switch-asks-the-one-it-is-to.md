# 0038: A switch to another agent asks that one alone, and changes nothing until it is ready

## Status

proposed

## Date

2026-12-26

## Context

[0028](0028-agents-programs-are-found-each-start-and-offered-once-signed-in.md) has every agent's program here asked once a session
whether it starts signed in, when the chat is opened with nobody answering in it. To switch from one to another, the page let the one
go and connected the other, and the chat was then one with nobody in it. So the first switch of a session started every program there
is and waited for the slowest, with nothing shown. Where the other could not be started, the one that had answered was gone too.

This supersedes 0028 in part: when a program is asked, and which. How it is asked, and what is said of one that is not signed in,
still hold.

## Decision

- A switch is one request. The program chosen is asked whether it is signed in, where that is not known this session, and no other
  is. Only once it is ready is the agent given it, with its model, and one of the person's own let go. Where it is not ready, or is
  refused, the one that answers stays, and the page says why.
- As the person opens the list of agents to switch to, those not asked yet this session are asked, side by side, each once. One
  chosen meanwhile waits for its own answer alone.
- The page shows the new one's name from the press on, with "connecting…" until it is ready, and then its model. Until then it shows
  no model. What is sent meanwhile goes to the new one.

## Reasons

- All but the asking takes a few hundredths of a second. A program takes as long as it takes to start, so what can be saved is
  asking programs nobody chose, asking one twice, and waiting before asking.
- Opening the list is the person's own press, and says that they may switch. It starts no program by itself, as 0028 has it.
- A switch that fails and leaves nobody is worse than one that did not happen.

## Alternatives considered

- **Asking every program as Ask is opened, with one answering.** The quickest first switch, but it starts the person's programs each
  session for a switch most sessions never make.
- **Switching at once, and checking after.** Its models are kept from an earlier session, so it could be shown ready at once. Where
  it is not signed in, the person would have asked it something before that was known.
- **Showing the old one until the new one is ready.** Nothing would say that the press was taken.

## Consequences

- The first switch of a session takes as long as the one chosen takes to say its models, less the time the list was open. A later one
  asks nothing.
- A program that was signed out as it was asked is asked again as it is chosen, since the person may have signed it in since.
- One that is signed out in mid-session is found out by the question it does not answer, as before.

## Where it lives

- `server/src/agent.rs` (`connect`, `ahead`, `standing_of`), `server/src/served.rs` (`POST /api/ask/connect`, `POST /api/ask/ahead`).
- `src/ask/helper.ts` (`switchTo`, `coming`, `ahead`) and `src/ask/agentline.tsx`.
- `scripts/engine.test.mjs` and `src/ask/switching.test.ts`.
