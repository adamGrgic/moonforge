# 0025: An app connects over MCP by an address, from Moonforge's own server for now

## Status

proposed

## Date

2026-12-23

## Context

"An app over MCP" in the Ask panel gave three things to paste: a command to run once in a terminal (`agent join`), the app's MCP
settings naming a program to start (`moonforge-engine mcp`), and words to say. The owner, 2026-12-23: "ideally we can just click
the mcp button and then the mcp server starts and agents can just connect to it given a server:port".

Mythwright's MCP door (its `mcp` crate) speaks only over standard input and output, so an app has to be given a command. A door
that an app reaches by an address belongs in Mythwright, beside the stdio one. It is not there yet, and Moonforge runs the version
of Mythwright it carries ([0023](0023-it-carries-a-mythwright-of-its-own.md)), which would have to be released first.

## Decision

- **Moonforge's server answers MCP's streamable HTTP at `http://127.0.0.1:<its port>/mcp`.** A JSON-RPC message comes as a POST.
  A request is answered as JSON, and a notification is answered 202. A GET is answered 405, since nothing is sent unasked.
- **It passes each message to Mythwright's own MCP door**, `mcp --as my-agent`, run as the agent of the person's own. The tool, its
  words and the commands it refuses are therefore Mythwright's, and a call holds exactly the scopes that agent is invited with.
  Each message is given a number of the door's own, so that two apps' ids never meet.
- **Pressing the button makes a secret**, sent as `Authorization: Bearer <secret>`. It is kept in the data folder and works until
  Disconnect, which ends it and stops the door. It goes in a header, not in the address, because an address is written into logs
  and histories. Both apps that take an address and a command-line agent's `mcp add` can send a header.
- **The agent is let in as an app connects**, by an invitation the server makes and hands over at once (`agent join`). Its
  credential is kept in a folder of the door's own (`engine/door`), not in the person's settings, and the name the app gives
  itself is kept as its program. An app that connects anew lets it in afresh.
- **What the agent is told to do is added to the door's own words**: to the instructions `initialize` answers, and to the tool's
  description. These are the words the manual way has the person say.
- **The line that adds it to a command-line agent is its runner's**, a file of `runners/` that names the program and gives the line
  ([0001](0001-labs-and-runners.md)). The server fills in the name, address and secret, and the page shows each such line by the
  title its file gives, beside the JSON for any app.
- **The manual way stays**, folded under "Instructions for a custom MCP setup", for an app that only takes a command.
- **It moves to Mythwright when Mythwright has it.** Then Moonforge's server drops its own door and gives the app Mythwright's
  address and a scoped secret instead.

## Reasons

- An address and a secret are one paste into an app's settings, or one command line. Three steps in two places were where people
  stopped.
- Here it can be done now, against the version Moonforge carries, with no release of Mythwright first.
- Passing messages to Mythwright's door, rather than writing the tool again, keeps one tool, one list of refusals and one set of
  scopes, whichever way an app comes in.
- The server listens on 127.0.0.1 alone, and refuses a page of another site and a name of the web pointed at it, as it does for
  every path. The secret keeps out other programs of the machine's other users.

## Alternatives considered

- **Writing the tool again in Moonforge's server.** Two tools to keep the same, and Mythwright's list of refused commands to copy.
- **The secret in the address's path.** Every app asked for takes a header, and an address is written into logs and histories.
- **Waiting for Mythwright's `mcp` crate to speak HTTP.** It is right in the end, and the card for it is filed, but it waits on a
  release that Moonforge would then carry.
- **Letting the agent in as the button is pressed.** The invitation works once, within the hour, and an app may be connected later.

## Consequences

- The app connected last over MCP is the agent of the person's own. One that joined by the manual way is let go when an app
  connects by the address.
- A command runs for at most two minutes, as in Mythwright's door. The door waits two and a half minutes for its answer.
- When Mythwright's door speaks HTTP, `server/src/door.rs` and the route to it are taken out, and the Connect view keeps its words.

## Where it lives

`server/src/door.rs`; `ready_door`, `door` and `join_door` in `server/src/agent.rs`; `door_folder` and `door_command` in
`server/src/engine.rs`; `/mcp` and `/api/ask/door` in `server/src/served.rs`; `src/ask/connecting.ts` and the Connect view in
`src/ask/chat.tsx`. The lines to add it by are `runners/*.json`, read by `server/src/runners.rs`. Error 1009 in `docs/errors.md`. Checked by `server/tests/suite/door.rs`, `server/tests/suite/runners.rs`, `src/ask/connecting.test.ts` and
`src/unnamed.test.ts`, which holds the page's code to naming no program and no company.
