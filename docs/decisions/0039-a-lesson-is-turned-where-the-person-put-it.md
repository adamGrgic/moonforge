# 0039: A lesson whose place another took is turned where the person put it, also in a part of their own

## Status

accepted

Superseded in part by [0040](0040-a-lesson-is-brought-up-where-the-person-put-it.md) (proposed): newer words reach a lesson that is not turned.

## Date

2026-12-26

## Context

A lesson turned into Python has a new id and takes the place of the old one, which ships no longer
([one-download.md](../one-download.md#one-language-on-each-path)). [0015](0015-what-ships-and-what-a-person-changed-are-two-layers.md)
merges only the parts that ship, and says: "A person's own parts and workspaces, and any copy of one that ships, have ids of their own
and are never touched." It was written before a lesson could take another's place.

A person can move lessons that ship into parts of their own, or drop a folder of them between two parts. There the old lesson stayed
after the update, its check gone with it, and no Python lesson came beside it. In a workspace arranged so, every turned lesson lost its
check.

Nor could the app tell whether such a lesson was changed. A lesson that is moved to another part is written there whole, with the texts of
that day. Those texts say nothing of who wrote them, and no update reaches them after.

This supersedes 0015 in part: that one sentence, in this one case. All else in it still holds.

## Decision

- **A part of a person's own is touched where a lesson that ships took the place of one that stands in it, and nowhere else.** Newer
  words of a lesson that is not turned still do not reach it.
- **The new one comes where the old one stands**, in the folder and at the place the person gave it. If nothing in the old one is theirs,
  the new one takes its place and the old one goes. Else the old one stays letter for letter, and the new one stands right before it.
- **What is theirs is any text that never shipped.** Each turned lesson is packed with short digests of every text the old one ever
  shipped with: its words, its code and each step's code, and its titles and its file's names as they were. A text that is not among them
  counts as the person's. So does a file they put in it, an output they kept, words that wait to be put in, and a run of code that never
  shipped. Where a lesson has no digests, all of it counts as theirs.
- **The digests are made once, from the repository's history**, by `node scripts/courses.mjs earlier courses`. They are in
  `courses/turned/earlier.json`, which is committed. The packer reads that file, and neither the app nor a test needs git.
- **A name they gave stays**, and does not alone make the old lesson theirs. Where only the number differs from the title that shipped,
  their number stays and the title is the new one.
- **A lesson that is its part** has no folder. Untouched, its Python one stands there the same way. Where the old one is kept, the new one
  comes in a folder of its own before it, and nothing of theirs is moved.
- **It stands once.** Where the part it ships in has the new one too, it is taken out there, and its runs and its done mark go with it. If
  they wrote in it there, it stays there, and the old one stays as it is.
- **It comes once.** What was turned is recorded in that part (`moonforge.taken`), so a lesson they delete after it does not come back,
  nor does a done mark they took away.

## Reasons

- A lesson with no check teaches less than one with it, and the person did not ask for its check to go by arranging their lessons.
- To take a text of theirs for ours loses it. To take one of ours for theirs shows a lesson twice. So whatever is not known to have shipped
  is theirs.
- Weighed against the last old version alone, most lessons nobody touched would count as changed: the courses changed several times in the
  days before they were turned.

## Alternatives considered

- **To leave such a part as it is, and only offer the new lesson.** Somebody with a hundred of them would have a hundred presses to make.
- **To weigh the texts against the last old version.** Nearly every lesson moved earlier would be shown twice.
- **To pack the old texts whole.** They are many times the size of their digests, and only whether two are the same is asked.
- **To write into the part who wrote each text as a lesson is moved.** That helps from then on, and not where lessons were moved before.
- **To write the new lesson's texts into the part.** Then nothing would say again which are the person's. They are read as they ship, as in
  a part that ships.

## Consequences

- A lesson that was turned in a part of their own is from then on merged with newer versions as in a part that ships, but for its place,
  which is theirs. One that ships no longer after that stays there as it was taken.
- Where a lesson in JavaScript changes before it is turned, the digests are made again. A test says so for as long as any ships.
- A title, a file's name or a text that shipped only in a version the repository does not hold counts as the person's, and is kept.
- An old lesson that stands in another part that ships is as it was before this: its new one comes where it ships.

## Where it lives

`src/earlier.ts` (the digests, and what is weighed by them), `scripts/earlier.mjs` (made from the history), `scripts/courses.mjs`
(`earlier`, and packing them), `src/updates.ts` (`turn`, `standing`, `withoutUntouched`), `src/tree.ts` (`olds`, `turn`, `givesUp`),
`src/places.ts` (`turnOwn`), `src/ownturned.test.ts` and `scripts/earlier.test.mjs`.
