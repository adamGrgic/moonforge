# 0036: It answers at names the person lists, beside this machine's own

## Status

proposed

## Date

2026-12-24

## Context

The server listens on this machine alone and answers a request only when it was asked at 127.0.0.1 or localhost, with an
Origin of the same address or none. A page of another site, or a name of the web pointed at this machine (DNS rebinding),
is refused by that check whatever it says.

A person wants their own Moonforge on another device of theirs, such as a phone, through a private network that serves this
machine's port to their devices over https. The request then arrives through that proxy with the network's name in its
Host and Origin, and is refused as asked from somewhere else.

## Decision

The person may list names of their own that Moonforge answers at beside this machine's: `./moonforge reach add NAME`,
`reach list` and `reach remove NAME`, kept in the data folder, none until they add one. A request is answered at a listed
name only with an Origin of that same name over https, or with none. A name listed with its port is that port alone; one
listed without a port is every port of that machine.

A device of theirs signs in as a window here does, with a link that works once: `./moonforge open --link --at NAME` prints it
at that name, made only for a name that is listed. It waits ten minutes instead of two, because it is made on this machine
and sent to the other device, which has no command line. Who makes it is the person or the agent at their command line.

A refusal at a name not listed says the command that lists it. Listing has no act: the agent beside the person cannot widen
where Moonforge answers, only the person at this machine's command line can.

## Reasons

- What guards against other sites stays the default, untouched: nothing is reached at a new name until the person names it.
- Whoever can read the data folder can list a name, and can already read everything else in it: the list adds no reader.
- Mythwright does the same for its own server: names its owner tells it, and none else.
- Https alone for a listed name: the names it is for are served over https by what proxies them, and a page of plain http
  at that name is not one of theirs.

## Alternatives considered

- **Listen on every address, or on the private network's.** It would answer anyone who can reach that address, and the
  network's address changes with it. The proxy already reaches this machine's own address.
- **Answer any name that ends in the private network's suffix.** It names a company's product in the code, which Moonforge
  does not do, and it trusts a whole suffix where the person meant one machine.
- **A setting in the page.** A page could then be made to widen where it answers. The list is the person's, at this machine.
- **Links that last as long as on this machine.** Two minutes is too short to make a link here, send it and open it there.

## Consequences

- A phone or another computer of the person's reaches their own Moonforge through what they run for it, and signs in once.
- A listed name is trusted as this machine's own is: list only names of networks that are the person's.
- What the page looks like on a small screen is a matter of its own.

## Where it lives

`server/src/reach.rs` (the names), `server/src/served.rs` (`ours`, the refusal, `/api/link` with `at`), `server/src/main.rs`
(`reach`, `open --at`), `moonforge` (`reach`, `open --link --at`), `server/tests/suite/reach.rs`, error 1011 in
`docs/errors.md`, and README's *On another device of yours*.
