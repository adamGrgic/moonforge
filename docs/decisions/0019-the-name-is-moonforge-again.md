# 0019: The name is Moonforge again

## Status

accepted

## Date

2026-12-22

## Context

[0013](0013-moonforge-is-called-pluto.md) renamed the app Pluto on 2026-12-21, and [0017](0017-its-id-is-pluto-too.md) gave it the id
`pluto` the next day. A search then found a registered US mark for learning software under that name. Its owner asked for Moonforge
again. This supersedes the parts of 0013 and 0017 that name it Pluto and give it that id. Their way of carrying a person's work across
a rename holds. Entries 0013 to 0018 say Pluto: they are not rewritten, and where they say it they mean Moonforge.

## Decision

Everything people read says Moonforge, and its id is `moonforge` again: the command `./moonforge`, its server `moonforge-server`, its
settings `MOONFORGE_…`, its folder `moonforge` in the user's data, its keys `moonforge.…`, its project and topic `moonforge.act` in the
Mythwright it runs, the window's place and storage, the cookie and the word its frames are spoken to by. The Windows install puts it in
`Programs\Moonforge` as Moonforge in the Start menu. The command `./pluto` and each `PLUTO_…` setting are gone.

What a person made under `pluto` is carried to `moonforge`, by a rename each, where `moonforge` has none yet. What was kept under
`moonforge` and never moved is read as it is.

- The data folder `pluto` becomes `moonforge` as `./moonforge` starts. Where `moonforge` is the link the earlier move left, it is
  taken away first, and `pluto` is left as a link to `moonforge`. Where `moonforge` is a folder of its own, nothing is moved.
- The server is started with `--was pluto`, and renames each file it kept as `pluto.…` to `moonforge.…` before it serves.
- The page renames what a browser or the window kept as `pluto.…`, and the kit's layout of that id, as it starts.
- `./moonforge window` renames the window's own folders from `pluto…` to `moonforge…`.
- The project `pluto` in the Mythwright it runs is given the id and name `moonforge`, and that Mythwright is started again.
- A package beside it made as `pluto-…` is still found, where no `moonforge-…` of the same name is beside it.

## Reasons

- Going public under a name already registered for learning software would risk the mark.
- Moonforge is the name it had before, so nothing new is chosen, and its factory project and cards kept that name throughout.
- Each move is a rename, as 0017 said: nothing is copied, nothing is left half way, and a second start finds nothing more to do.

## Alternatives considered

- **Another new name.** None of those searched was better, and each would need the same carrying again.
- **The name back, the id left `pluto`.** The old name would stay in every key and in what the agent is told, for good.
- **Nothing carried.** What was made in the two days under `pluto` would seem gone.

## Consequences

- The Windows install takes the shortcut Pluto out of the Start menu. That shortcut runs `./pluto`, which is gone, so it fails until
  `desktop/windows.sh` is run again. The folder `Programs\Pluto` is left for whoever had it to remove.
- The data folder `pluto` stays as a link, because the Mythwright beside it keeps its project's folder by that path.
- An agent brought in under `pluto` is let go as its project is carried, and is chosen again, as 0017 says.
- The old name stays only in what carries a person's work and in the decisions. Those that carry it go once nobody can still have
  anything under `pluto`.

## Where it lives

`moonforge` (the folder, the window's folders, the packages, `--was`), `server/src/kept.rs` (`carry`), `server/src/agent.rs` (`carry`),
`src/renamed.ts` (the page), `desktop/windows.sh` (the shortcut), `scripts/moved.test.mjs` (the folder's move, played).
