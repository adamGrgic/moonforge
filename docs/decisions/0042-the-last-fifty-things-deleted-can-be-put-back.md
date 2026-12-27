# 0042: The last fifty things deleted can be put back, also after a reload

## Status

proposed

## Date

2026-12-27

## Context

Undo of a deletion stood in a notice for 20 seconds, and at most four notices are seen at once. After that, or after a reload, nothing brought
a deleted thing back. A person mostly finds out later that they deleted the wrong thing. The words of what is deleted were never erased:
only the lines of the tree that led to them were gone.

## Decision

- **"Deleted…" in the Project menu lists the last fifty things deleted**, the newest first: files, lessons, folders, parts, projects and
  workspaces, by the person or their agent. Each says its name, what it is, where it stood and when it went, and has **Put back**. One
  deletion is one line, a folder with all that was in it. What the app takes out by itself, as things are moved or made parts, is not in it.
- **What is kept is which thing it was and where it stood**, in one list for the whole app (`moonforge.deleted`): the lines of the tree that
  went, the ids of what stood beside them, the names of what they were in, and the time. No words are in it, and no done marks: those stay
  where they are.
- **For how long: until fifty more are deleted, or the list is over 256 KB.** The one deleted longest ago leaves first. The newest always
  stays, however large. No time runs out. Only the line goes: the words stay on the disk, unseen, as before.
- **Put back goes where it was.** Where its folder is gone it goes to the end of its part. A name that was taken since stays with the newer
  one, and this one gets a free name. Nothing made since is written over, and nobody is taken to another part.
- **Where its part, project or workspace was deleted too**, the line says which to put back first, and its button is off.
- **A line leaves the list once its thing is back**, by the list or by Undo in the notice, in every window. The ids of the last fifty put
  back are kept, so that a second press, there or in another window, does nothing, also where the thing was moved on since.
- **What was taken of a lesson that ships is written in its line only when a newer version passes the lesson over** while it is out. Until
  then its part has it.
- **A lesson that ships no longer, put back, stays**, marked as one no longer shipped, as a lesson the person changed does
  ([0015](0015-what-ships-and-what-a-person-changed-are-two-layers.md)).
- **Undo of a move puts nothing into a part that was deleted since.** The thing stays where it was moved to, and that is said.
- **The agent can do both** (`deleted`): list them, and put one back by its id.

## Reasons

- A thing is missed after a minute or a week, and the way back has to be there then.
- The words are kept anyway, so the way back to them costs little: fifty lessons of the courses that ship take 33 to 40 KB in the list.
- With what was taken of each lesson, which has its texts in it, only 39 of fifty lessons fitted into the 256 KB.
- Somebody who puts a lesson back wants it to stay. By the rule for lessons nobody changed, one no longer shipped would go again by itself.

## Alternatives considered

- **Deletions close together share one notice**, "14 things were deleted · Undo". It is small, and gone after 20 seconds, and it is all or
  nothing.
- **To leave it as it was.** A lesson missed a minute later stays gone.
- **To keep the whole tree as it was before each deletion.** Put back, it would undo what was made since, and it is far larger.
- **To leave out what was taken of a lesson altogether.** An update that waited would be forgotten, and a lesson no longer shipped would come
  back with no words.

## Consequences

- What is deleted still takes its room on the disk. Erasing it is another question, not decided here.
- A thing whose part went out of the list before it, or was taken back by the app, says so and cannot be put back from the list.
- After an update of the courses the lines of the lessons it changed are larger, some 7 KB each, and the oldest may leave for that.
- Two windows that delete in the same moment write one list, and the later write stands: the line of the other is lost from the list, and
  its Undo in the notice still works.
- A list that cannot be read is empty, and begins again with the next deletion. One that a newer version wrote is left as it is, and
  the list says so.
- Whatever deletes for a person or their agent goes by `Deleted`, and whatever the app takes out by itself does not.

## Where it lives

`src/deleted.ts` (the list), `src/deletedview.tsx` (the dialog), `src/placecommands.ts` (the command and the deletions), `src/changing.ts` (the
acts `remove` and `deleted`, and `moveAmong`), `src/tree.ts` (`putBack`, `passedOver`), `src/places.ts` (`putBack`), `src/deleted.test.ts` and
`scripts/deleted.test.mjs` (its size, over the real courses).
