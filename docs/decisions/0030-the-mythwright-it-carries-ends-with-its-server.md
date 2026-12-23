# 0030: The Mythwright it carries ends with its server, however the server ends

## Status

proposed

## Date

2026-12-23

## Context

The Mythwright Moonforge carries ([0023](0023-it-carries-a-mythwright-of-its-own.md)) was stopped only where its server was stopped in
order. 0023 said that a Moonforge that is killed leaves its Mythwright running until it is opened again. On 2026-12-23 six were found
left so. This supersedes that line of 0023, and nothing else of it.

## Decision

- **Its life hangs on a pipe.** The server starts it through a few lines of `sh` (`server/src/held.sh`), whose standard input is a pipe
  that the server holds and never writes to. The system closes the pipe when the server ends, by whatever signal. One small process
  waits for that beside the program, then sends it TERM, and KILL where it is still there five seconds later.
- **The program is still the server's own child.** The shell puts the program in its own place (`exec`), so the server waits for it and
  stops it as before, and it is told nothing new.
- **Only that very process is ended.** What waits knows it by its number and by when it began, so a number given again to another
  program is left alone. Nothing is looked for by name, so one of another Moonforge, or a Mythwright of the person's, is never touched.
- **Stopped in order, it is as before**: asked as its owner, and waited for with the pipe still open, for ten seconds at most. One that
  cannot be asked, or does not end within those ten, is ended by closing the pipe, where the server waited for it without end. The worst
  is then fifteen seconds: ten asked, and five between TERM and KILL.
- **One that an earlier server left in the same folder is not gone on with**, as it was before, since nothing would end it with this
  server. When this server first needs its Mythwright, the one left is stopped in order, as its owner, by the sign-in of that folder.
  One of this server's own is then started at the address it had. An agent's turn it had in hand is Mythwright's to take up again.
  One that will not stop within thirty seconds is said, with the program and the folder it serves, so that the person can end it.

## Reasons

- The pipe is closed by the system, not by the server, so there is no way for the server to end that leaves it open.
- It takes no outside package and no `unsafe`, which the server forbids.
- Started before the program is, it leaves no moment in which a killed server would leave one behind.

## Alternatives considered

- **The signal Linux sends a child when its parent dies** (`PR_SET_PDEATHSIG`, or `setpriv --pdeathsig`). It is sent when the *thread*
  that started the child ends, and the server starts it from the thread of one request: it would be ended as soon as that request was
  answered. It is also Linux's alone, and takes `unsafe` or a package.
- **Handling the signals in the server.** Nothing handles KILL, and it takes a package or `unsafe`.
- **The server's own program as what waits.** Whoever ends every process of the server's name would end both, and leave the Mythwright.
- **Mythwright watching the pipe itself.** This is the better place: an option of `mw serve` to end in order when its standard input
  closes. `mw help serve` (0.5.3) names none; it is asked for on Mythwright's own board, mythwright-1495. Once it has one, `held.sh`
  goes and the server only holds the pipe.

## Consequences

- On Linux, and in Linux beside Windows (WSL), which are the systems it runs on today, the server's suite and
  `scripts/engine.test.mjs` show it with a stand-in for Mythwright: the server killed by each of seven signals leaves none. Rust's
  runtime takes the first SEGV sent from outside for a stack that overflowed and goes on; the second ends it, and the Mythwright with it.
  The real Mythwright's answer to TERM is not yet seen. On another Unix, `ps` says
  when a process began in place of `/proc`: that is written and was never tried. On Windows itself the server does not run today, and
  there it would find no `/bin/sh` and say that Mythwright did not start.
- Killed with the server, both the Mythwright and what waits beside it are gone too. Where only the server and what waits are killed,
  the Mythwright is left, and the next server stops it when it first needs one. While a Mythwright of the person's is connected, the
  next server needs none, and does not look for one left.
- What waits reads when the process of that number began, and then sends the signal. A program that ended, and whose number was given
  to another in the few milliseconds between the two, would be sent it. A shell has no way to hold a process by more than its number.
- What a Mythwright itself started, such as an agent's program, is its own to end when it is sent TERM. One that had to be sent KILL
  ends nothing in order.

## Where it lives

`server/src/held.sh`; `held`, `start`, `begin` and `end` in `server/src/engine.rs`. Checked by `scripts/engine.test.mjs`, with the server
where it is built, and `held.sh` alone where it is not.
