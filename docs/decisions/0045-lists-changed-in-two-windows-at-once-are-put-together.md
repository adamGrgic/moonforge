# 0045: The workspaces and a part's tree, changed in two places at once, are put together

## Status

proposed

## Date

2026-12-28

## Context

The workspaces (`moonforge.workspaces`) and the tree of each part (`moonforge.tree`) are each kept as one list and written whole. Where two
change one list in the same instant, the last write stands and the other's change is gone. Texts and the lists of progress are compared by
the server before they are written, and put together where two differ. These two lists are not.

What is so today, each held by a test in `src/sameinstant.test.ts`:

- Of two projects, or two files of one part, made in two windows in the same instant, one is lost. The words of the lost file are still on
  the disk, and nothing leads to them, "Deleted…" neither.
- It does not take two changes. Going to another part writes the whole list of workspaces, so a click in one window loses the project made
  in the other.
- Of two files deleted in the same instant one is there again, and "Deleted…" has the line of the other alone.
- What a window makes after `./moonforge do` has read, and before it writes, is lost. What `do` made is lost where a window writes before it
  hears of it.

Between two windows the instant is short: at 50 ms apart nothing was lost. For `./moonforge do` it is longer. With the courses that ship,
155 to 260 ms went by between its reading and its writing, in seven runs on one computer, on a played server.

Nothing is built yet. This says which of three ways is proposed, what each costs, and what each can get wrong. The lines are estimates from
reading the code.

| | **A. The lists are compared too** | **B. One worker takes the changes in turn** | **C. Left as it is** |
|---|---|---|---|
| Two windows of one browser | both changes stay | both stay, where the browser has shared workers | one is lost |
| `./moonforge do` beside a window, or a second device | both stay | one is lost | one is lost |
| "Deleted…" | needs its own list put together too, or it gets worse (below) | as today, and right between windows | can miss a line, or have one of a thing that is there |
| Undo | works as it is: it goes by ids, in the list as it is by then | works as it is | may find nothing: "That project is not here any more." |
| Lines of code | about 160 | 250 to 350 | none |
| Lines of tests | about 220 | about 250 | none more |

## Decision

**A is proposed.** The workspaces, each part's tree and the list of what was deleted go the way of progress: each is written with the revision
it was made from, and where another is there the two are put together by id and written again.

**One rule for both lists: a deletion takes what was there when it was pressed, and nothing else.** It takes that whatever the other renamed or
moved meanwhile, and it does not take what the other put in.

| One window deletes it, and the other… | In a part's tree | In the workspaces |
|---|---|---|
| **renames it**, or something in it | It is deleted. "Deleted…" has it under the name it had. The new name is lost. | The same. |
| **moves it**, or moves something out of it | It is deleted, with all that was in it, wherever it was moved to. Put back, it stands where it stood before. | The same, for a project moved to another workspace. |
| **makes something in it, or moves something into it** | The folder is deleted. What was put in stays, at the top of the part, where a thing whose folder is gone goes already. | The project or workspace is **not** deleted, and stays whole. A part cannot stand outside a project. |
| **writes a text in it** | It is deleted, and the text is kept with what was written, as today. Put back, it has it. | The same, for all that is done in a part. |
| **deletes the last one beside it** | Nothing special: a part may be empty. | The one deleted by the later write stays, since a project has a part, a workspace a project, and there is always one workspace. |

The rest, for both lists:

- What only one of them changed is as that one made it, a field at a time: the name, and what it stands in.
- Where both renamed one thing, or both moved it, the later write stands, as it does today a second apart.
- What both made stays. Where the two have one name in one place, the later one gets a free name, as what is put back does.
- The order is that of the list that is there. What a window made or moved goes after the one it stood after, as what is put back does.
- Two folders each moved into the other: the later move is not made.
- Which part is open is as the later write says. Where that is gone, it is the one beside it.
- Of what the app notes as given (`came`), all that either has.
- A window says nothing of what it put together. Its tree shows it.

**"Deleted…" is put together too**, by the ids of its lines: what either put in is in, what either put back is out, and the newest fifty stay.
Without that, A would do harm: both deletions would stand in the tree, and the line of one would be lost. After its notice nothing would
lead back to that thing. Where a deletion gave way, its line stays until somebody presses it. That does nothing, since the thing is
there, and the line goes.

**An older window beside a new one** sends no revision, so it writes over what is there, as today. What a new window writes at the same time is
put together with it. So half of the loss is left until the older window is loaded again. The lists look as they did, with no new sign in
them, so an older window or an older `./moonforge do` reads them as before, and one can go back to an older version.

**An older server beside a new window**: the server needs no change. It compares whatever comes with a revision, whichever name it has. One from
before it compared anything writes all as it comes, and answers that it is written: as today, and no worse.

**With no server** the lists are compared in the browser's database, as progress is. An older window there writes to the browser's store alone,
which the new ones no longer ask. What it changes is lost once a new one writes, until it is loaded again.

## Reasons

- It mends all three: two windows, the command line, and a second device. The command line has the longest instant, and B does nothing for it.
- The way is there and tried: the server, the sending again and the news stay as they are. New is how two lists are put together.
- Undo and "Deleted…" find things by their ids and put them back into the list as it is by then. So they fit lists that were put together.
- Where nothing is lost for good, the simple rule is enough: what a deletion takes is under "Deleted…", and all else stays.

## Alternatives considered

- **B. The shared worker of [0043](0043-one-shared-worker-holds-the-news-for-all-windows.md) takes changes in turn.** To take whole lists in turn
  mends nothing, for the later one was still made from the older list. It would have to take each change by what it does, or put lists together
  as A does. 28 methods of `src/places.ts` and `src/tree.ts` change a list and answer at once, and would have to wait for the worker, with
  those who call them. It does nothing for `./moonforge do`, for a second device, or for a browser with no shared workers, as on many phones.
- **C. Left as it is.** It costs nothing, and one person at one keyboard hardly meets it. It is right if nobody lets an agent use `./moonforge do`
  while they work. The tests then stay, and say what is so.
- **Only `./moonforge do` compares.** The longest instant is mended. But nearly all the cost of A is in how two lists are put together, and
  that is the same.
- **`./moonforge do` does its act again on what is there.** One act writes several names: a file its words and the tree, a move two trees. If one
  is written and the next refused, the act done again is done twice.
- **What was changed is never deleted.** A folder deleted by one would come back because the other renamed a file in it.
- **What was moved out of a deleted thing stays.** Then a workspace put back brings a project that stands elsewhere by now, and it is there
  twice (tried).

## Consequences

What it would cost: a file of its own for how lists are put together, about 120 lines, and about 40 changed in `src/shared.ts`, `src/ask/link.ts`
and `scripts/do.mjs`. None in `src/tree.ts` or `src/places.ts`. The five tests of `src/sameinstant.test.ts` are turned round, and about 220
lines of tests come: each row of the table in both orders, three windows at random, an older window, and no server.

What it can get wrong, and what has to be held by a test:

- **A project with no part.** It is left out as the list is read, and where all are so, the app begins anew as on its first day (tried). The
  last one of anything has to stay.
- **A project that stays with only what was put in.** "Deleted…" then finds it there, puts nothing back and lets its line go, and its older
  parts are nowhere (tried). It has to stay whole.
- **Two folders in each other.** Both are out of sight, with all in them (tried), and what looks upward from one of them never ends (read).
- **One id for two things.** A workspace, its project and its part may have the same id, as rocketfactory's have. They are told apart by what they
  are, too.
- **The news after a break.** What is compared is told one by one as it is read again. A new part would be told before its tree is there.
  The two lists have to be told last.
- **Closing a window with no server.** The lists are then written a moment after the change and not at once, as progress is.

What stays as it is:

- An act that writes several names is not one step. A thing moved to one part in one window, and to another part in another, stands in both.
- What was taken of the lessons that ship (`moonforge.taken`), the names that ship (`moonforge.shipped`) and the page's tabs are still written
  whole. Of these the app makes good most by itself at its next start (read, and not tried).

## Where it lives

Today: `become` in `src/places.ts` and in `src/tree.ts`, `write` in `src/deleted.ts`, and `src/sameinstant.test.ts`, which shows the loss. Once
it is built: a file beside `src/progress.ts`, with `src/shared.ts`, `src/ask/link.ts` and `scripts/do.mjs`, which already do so for progress.
