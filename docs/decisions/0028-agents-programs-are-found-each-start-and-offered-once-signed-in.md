# 0028: Agents' programs are found afresh at each start, and offered only once they start signed in

## Status

proposed

## Date

2026-12-23

## Context

Run one for me, in the Ask panel, offered a button for each agent's program the carried Mythwright found on its `PATH`. That
`PATH` was the one `./moonforge build` saved from the terminal it ran in, since Moonforge opened from the Start menu through WSL
has next to none of its own. So a program installed after the last build was not seen. A program that was there but not signed
in got a button anyway, and failed only once it was pressed. And the single download that is planned has no terminal to save a
`PATH` from.

## Decision

As its server starts, Moonforge asks the person's own login shell for its `PATH` (`$SHELL -lc`, given three seconds, nothing on
its input, and nothing of what it prints read but the `PATH`). That comes first, then the `PATH` it was started with, then the
one the build saved, each folder once. The carried Mythwright, and every program the server starts, is given it. Where the
shell does not answer in time, the other two are used, and the server's log says so.

Whether a program is signed in is asked of the carried Mythwright, by what it already has: `POST /api/providers/{name}/models`,
the same as `mw agent try`, which starts the program as a turn would and asks which models it offers, sending no prompt. It is
asked once a session, when the chat is first opened with nobody answering in it, every program at once, and again when the
person presses Check again. It is never asked as the server starts, and never by itself.

Run one for me then shows a button for a program that is ready, and for one whose package cannot ask it anything without
giving it work. A program that is there and did not start signed in is a line instead, saying to run it once in a terminal to
sign in. One that is not there is not listed. Where none is ready it says so, with the ways to connect one's own as before.

## Reasons

- The login shell is where the person's own `PATH` is made, so asking it each start finds what they installed since.
- Mythwright already knows how to start each program and ask it something that is no prompt (decision 0002: lean on the three it
  stands on). Asking costs a few seconds once a session, which a button that fails costs every time it is pressed.
- A program is still started to check it. The panel says so: "Checks each agent once, without asking it anything."

## Alternatives considered

- **Only the saved `PATH`, as before.** Stale after any install, and the single download has none.
- **The launcher asking the shell.** Works for `./moonforge` alone, not for a server started any other way, and is harder to test.
- **An interactive shell (`-i`).** It would also read files only an interactive shell reads, but they may print, ask, or wait
  for a terminal. A login shell is what the brief asked for; a folder only an interactive shell adds is not found.
- **Looking for the program's sign-in files.** Each program keeps them its own way, and reading them is reading the person's
  credentials, which Moonforge never does.
- **Checking in the background over and over.** Starts the person's programs when nobody asked.

## Consequences

- A package that comes with Mythwright and is not installed is installed in the carried one as it is checked, as choosing it
  would. In a Mythwright the person connected, nothing is installed, and such a program is offered unchecked.
- Packages whose program cannot be asked without work (its models are listed, or not said) are offered unchecked, as before.
- Whether a program that answers which models it offers is really signed in is that program's to say: one that answers
  without its sign-in would be offered and still fail as it is used.
- A program installed while Moonforge runs is found at its next start, not by Check again.
- On Windows itself the same would read the person's and the machine's `Path` from the registry, as they are now. That is not
  built.

## Where it lives

- `server/src/found.rs`: the `PATH` asked of the login shell and joined, how each program stands, and what Run one for me is given.
- `server/src/engine.rs`: every program it starts is given that `PATH`.
- `server/src/agent.rs` (`readiness`, `looked`), `server/src/served.rs` (`POST /api/ask/check`).
- `src/ask/chat.tsx` and `src/ask/helper.ts` (`runnable`, `check`): what the panel shows.
- `server/tests/suite/found.rs` and `src/ask/runnable.test.ts`, with stand-ins alone.
