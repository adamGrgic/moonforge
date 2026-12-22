# 0013: Moonforge is called Pluto, and its id stays

## Status

accepted, superseded in part by [0017](0017-its-id-is-pluto-too.md) and [0019](0019-the-name-is-moonforge-again.md)

## Date

2026-12-21

## Context

The app was called Moonforge. Its owner renamed it Pluto, the second template app of the stack it stands on. Earlier entries say
Moonforge: they are not rewritten, and where they say it they mean Pluto.

## Decision

Everything people read says Pluto: the page's and the window's titles, the Start menu, the lessons, the documents, the errors and
what an agent beside the person is told. The command is `./pluto`, its server `pluto-server`, its settings `PLUTO_…` and its folder
`pluto` in the user's data. The packages of courses beside it are folders `pluto-…`.

The app's id stays `moonforge`, and with it the names of what is kept: the keys `moonforge.…`, its project, key and topic
`moonforge.act` in the Mythwright it runs, the window's place and storage, the cookie, and the words its frames are spoken to by.

What it kept under the old name comes along: `./moonforge` forwards to `./pluto`, each `MOONFORGE_…` is heard where its `PLUTO_…` is
not said, and the folder `moonforge` in the user's data is moved to `pluto` as it starts.

## Reasons

- A name is what people read; an id is what things are kept by. Changing the id would leave behind every project, layout and
  conversation made so far, for nobody to see.
- The folder is moved with one rename, so nothing is copied and nothing is left half way.

## Alternatives considered

- **The id renamed too, and what was kept moved to it.** The Mythwright it runs keeps its project by its id and its folder by its
  whole path, and the window keeps its storage by the id: each would need a move of its own, in programs that are not this one's.
- **A new folder, the old one left.** What was made would seem gone.

## Consequences

- The old name stays where the id is, and in the forwarders, which go once nothing says them.
- The folder `moonforge` in the user's data is left as a link to `pluto`, because the Mythwright beside it keeps its project's folder by
  that path. It is moved only while nothing of it runs: a server running from it is stopped first. Where both are there, nothing is
  moved, and it says so.
- The Windows install puts the app in `Programs\Pluto` and takes the shortcut Moonforge out of the Start menu. The folder
  `Programs\Moonforge` is left for whoever had it to remove.

## Where it lives

`pluto` (the move, and the old names heard), `moonforge` (the forwarder), `desktop/windows.sh`, `src/engine/build.sh`,
`server/Cargo.toml`, `server/src/agent.rs` (its project named by the id), `src/info.ts`.
