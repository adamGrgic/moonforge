# 0017: Its id is pluto too, and what was kept under the old one is carried to it

## Status

accepted, superseded in part by [0019](0019-the-name-is-moonforge-again.md)

## Date

2026-12-22

## Context

[0013](0013-moonforge-is-called-pluto.md) gave the app the name Pluto and kept its id `moonforge`, so that nothing kept by the id was
left behind. It also kept the old command `./moonforge`, a folder that forwarded to the new ones, and each `MOONFORGE_…` setting. Its
owner asked for Pluto wherever it can be said, with no backward compatibility kept, as it is made public. This supersedes the part of
0013 that kept the id and the forwarders. The rest of 0013 holds.

## Decision

The app's id is `pluto`: its keys `pluto.…`, its project and topic `pluto.act` in the Mythwright it runs, the window's place and storage,
the cookie and the word its frames are spoken to by. The command `./moonforge` and each `MOONFORGE_…` setting are gone.

What a person made under the old id is carried to the new one, by a rename each, where the new one has none yet:

- the data folder `moonforge` becomes `pluto` as `./pluto` starts, as 0013 says;
- the server is started with `--was moonforge`, and renames each file it kept as `moonforge.…` to `pluto.…` before it serves;
- the page renames what a browser or the window kept as `moonforge.…`, and the kit's layout of the old id, as it starts;
- `./pluto window` renames the window's own folders, kept by the id, from `moonforge…` to `pluto…`;
- the project `moonforge` in the Mythwright it runs is given the id `pluto`, with its channels and what was said in them, and that
  Mythwright is started again to carry it.

## Reasons

- Nothing a person reads says the old name, and nothing in the code does but what carries a person's work across.
- Each move is a rename, so nothing is copied, nothing is left half way, and a second start finds nothing more to do.
- Where the new id has something already, the old is left beside it: nothing a person made is written over.

## Alternatives considered

- **The id kept, as 0013 said.** The old name would stay in every key, in the agent's words and in what the window keeps, for good.
- **A new id with nothing carried.** What was made so far would seem gone.

## Consequences

- An agent brought in under the old id was told words that name it. As the project is carried it is let go, and is chosen again.
- A server still running under the old id is stopped by `./pluto` and started again, so that it carries what it kept.
- A browser tab signed in under the old id's cookie is signed in again by a new link from `./pluto open`.
- The old name stays only in what carries a person's work, in the Windows install taking the old shortcut out of the Start menu, and
  in the decisions that record it. Those that carry it go once nobody can still have anything under the old id.

## Where it lives

`pluto` (the folder, the window's folders, `--was`), `server/src/kept.rs` (`carry`), `server/src/agent.rs` (`carry`, the project),
`server/src/engine.rs` (`again`), `src/renamed.ts` (the page), `desktop/windows.sh` (the shortcut).
