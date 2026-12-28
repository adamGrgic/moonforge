# 0040: A lesson with nothing of theirs in it is brought up to what ships, also in a part of a person's own

## Status

accepted

Superseded in part by [0041](0041-a-new-lesson-is-offered-where-the-person-put-its-course.md) (accepted), in one clause, "no lesson is added
to a part of their own": none is added unasked, and a new one is offered there and goes in at a press.

Since 2026-12-27, "a step whose code changed" is one that changed in more than its comments, empty lines and spaces at a line's end, here as
where it ships; it says why its mark went ([languages.md](../languages.md#how-a-lesson-is-held-today)).

Since the same day what was done of a lesson goes with it as it is moved, by whichever way, and back with Undo: that it is done, which steps
are right and which are to be answered again (`carryMarks` in `src/progress.ts`). Its runs still stay. Marks that a move before this left
behind are given back once, as the app starts, where exactly one part holds the lesson (`leftBehind` in `src/places.ts`), and
`scripts/ownparts.mjs` counts those too.

Since 2026-12-28, "the whole lesson stays letter for letter" has one exception: the lines that say what a program is run with, where they are
known to have shipped. The digests say so where the program that ships now, with the old lines in it, is one that shipped. They are given
once for each version (`moonforge.lined`), so that lines the person puts back stay ([languages.md](../languages.md#how-a-lesson-is-held-today)).

## Date

2026-12-26

## Context

A lesson moved to a part of a person's own was written there whole, with the texts of that day, and no update reached it after. A sentence
that was wrong on that day stayed wrong for good. Its test was read as it ships now, so the words and the program could be older than the
check that judges them. [0039](0039-a-lesson-is-turned-where-the-person-put-it.md) touches such a part only where another lesson took the
place of one in it.

This supersedes 0039 in part, in one sentence: "Newer words of a lesson that is not turned still do not reach it." All else in it holds.

## Decision

- **A lesson that ships, stands in a part of their own and has nothing of theirs in it is brought up to what ships now**, where it stands:
  its words, its code, the code of its steps, steps that are new and steps that are gone. Its place, its folder and a name they gave stay.
  So does the number of its name, which says where they put it.
- **What is theirs is weighed as 0039 weighs it**: a text or a file's name that never shipped, a file they put in it or moved out of it, an
  output they kept, a run of code that never shipped, words that wait to be put in. With any of these the whole lesson stays letter for
  letter, and nothing is offered or marked. Where nothing is known of its old texts, one that is not as it ships now is theirs.
- **It is weighed as it comes into the part.** Where nothing in it is theirs then, what it is at that moment is recorded in that part
  (`moonforge.taken`), as in a part that ships. From then on it is merged by that record, a field at a time, by the rules of
  [0015](0015-what-ships-and-what-a-person-changed-are-two-layers.md): for what they write in it after, for its done mark, and for a step
  whose code changed.
- **One moved before this is weighed as the app starts**, by digests of every text it ever shipped with. If nothing in it is theirs, it is
  recorded with the texts that stand there, and merged from those.
- **The digests cover every lesson of the courses**, and are made once. A mended sentence does not ask for them again.
- **The app's own lessons have them too**: the same command loads each old version of their modules, and writes `src/course/ownearlier.ts`.
- **A step they took out stays out.** Where the old words give a place to a file that is not there, they took it out; any other file that is
  not there is new, and comes.
- **Nothing else comes or goes.** A lesson they deleted does not come back, one that ships no longer stays as it is, two copies each stand
  where they are, and no lesson is added to a part of their own.

## Reasons

- Whoever arranges the lessons does not ask to be left with old mistakes.
- A text of theirs that is lost cannot be had again, and an old text that is kept can. So whatever is not known to have shipped is theirs.
- The version a lesson was moved with is known for certain only at the move. Recorded then, it needs no history after.

## Alternatives considered

- **To take along what the part it left had recorded of it.** That says what was taken there and not whether anything is theirs now, a part
  of one's own often has no such record, and a lesson moved twice, or back by Undo, would need it carried each time. Weighed as it
  arrives, it is the same wherever it comes from.
- **To make the digests again at every release.** Whoever mends a sentence would have to know of it, and one that was forgotten would leave
  a lesson old for good, with nothing to say so.
- **To merge a lesson in part, where something in it is theirs already as it is first weighed.** What the version they began from was is not
  known, so new words could come beside a program that was written to the old ones.
- **To offer the newer version there.** The person would be asked, lesson by lesson, about what they had not touched.

## Consequences

- `courses/turned/earlier.json` is 165 KB, from 34 KB, and the packed index 3.90 MB, from 3.78 MB.
- The digests must hold every version that shipped before this does. A lesson changed between their making and the release is covered still,
  since what ships now counts beside them; one changed twice in that time is not, and the version between counts as the person's.
- A lesson of a package beside the app has no digests, unless the package makes them. One that was moved before this is followed only if it is
  as it ships on the day it is weighed. One moved since is followed like any other.
- A lesson that a person moved into another part that ships is as it was before this.
- A run kept under a lesson's old part does not count where it stands now.
- `node scripts/ownparts.mjs <folder of data>` counts how the lessons in such parts stand, with the app's own weighing. It names lessons and
  parts by their ids, prints no text and writes nothing.

## Where it lives

`src/updates.ts` (`theirs`, `asTaken`, `standing`), `src/tree.ts` (`follow`, `recorded`, `bring`, `standings`), `src/places.ts`
(`followOwn`), `src/earlier.ts` and `src/course/ownearlier.ts` (the digests), `scripts/earlier.mjs` and `scripts/courses.mjs` (making and
packing them), `scripts/ownparts.mjs` (the count), `src/ownfollowed.test.ts`, `scripts/followed.test.mjs` (every real lesson, in every
version the history has) and `scripts/ownparts.test.mjs`.
