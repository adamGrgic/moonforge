// How long a notice with Undo stays: long enough to read slowly, or to look at what changed first. And what is said of a change that is
// not saved, and of a lesson no longer shipped.

import type { Saving } from './saving.ts';

/** How long every notice with Undo stays, in milliseconds, but a settled update's (below). The kit's own 7 seconds were too short. */
export const UNDO_MS = 20_000;

/** The part of the kit's notices used here: `add` gives the notice's id, `dismiss` takes it away (`ms: 0` stays until it is closed). */
export interface Notices {
  add(text: string, options: { ms: number; action: { label: string; run: () => void } }): number;
  dismiss(id: number): boolean;
}

/** Has the notices stand behind a dialog, and not over its buttons, by a mark on the page that app.css reads. Their time runs on. Answers
 *  how to bring them in front again. */
export function noticesBehind(page: { dataset: DOMStringMap }): () => void {
  page.dataset.noticesBehind = '';
  return () => void delete page.dataset.noticesBehind;
}

/** What is said while something is not saved: one line, whatever it is of and however much. */
export const NOT_SAVED = 'What you did last is not saved yet. It is tried again by itself: keep this window open until this line goes.';
/** What is said of a change that will not be taken: `name` is that of the file or the lesson it is of, null where it is of something else. */
export const untakenSaid = (name: string | null, why: string): string => `Your last change${name === null ? '' : ` to ${name}`} could not be saved. ${why} What you see is still yours, and is sent again with your next change to it.`;

/** The part of the kit's notices that lines with nothing to press use. */
export interface Lines {
  add(text: string, options: { ms: number; kind?: 'error' }): number;
  dismiss(id: number): boolean;
}
/** Says what of a window's changes is not saved (saving.ts): one line where something has not been for a while, which goes once all is;
 *  and one for each change that will not be taken, once, until it is closed or something else is saved there. `nameOf` names what is kept
 *  under a name, where the person has a name for it. Answers how to stop. */
export function savingSaid(notices: Lines, saving: Pick<Saving, 'listen'>, nameOf: (key: string) => string | null): () => void {
  let line: number | null = null;
  const untaken = new Map<string, number>();
  return saving.listen({
    late: (is) => {
      if (line !== null) notices.dismiss(line);
      line = is ? notices.add(NOT_SAVED, { ms: 0 }) : null;
    },
    untaken: (key, why) => {
      const said = untaken.get(key);
      if (said !== undefined) notices.dismiss(said);
      untaken.delete(key);
      if (why !== null) untaken.set(key, notices.add(untakenSaid(nameOf(key), why), { ms: 0, kind: 'error' }));
    },
  });
}

/** The most letters of a lesson's name in the way back: with it, the notice's words are two of its lines at most. */
const MOST_NAMED = 32;
/** The way back from a lesson that another leans on, as a notice: where one came from, its name cut where it is long; what the button says;
 *  and as the notice's tip the whole of that, with where the lesson is. */
export function wayBack(from: string, lesson: string, where: string): { text: string; label: string; tip: string } {
  const letters = [...from];
  const short = letters.length > MOST_NAMED ? `${letters.slice(0, MOST_NAMED - 1).join('').trimEnd()}…` : from;
  return { text: `You came here from ${short}`, label: 'Go back', tip: `You came here from ${from}. This lesson, ${lesson}, is in ${where}.` };
}

/** What the head of a lesson no longer shipped says, in its parts: `took` where another took its place, its title between the two halves,
 *  which leads there. */
export interface Gone {
  first: string;
  took: { before: string; title: string; after: string } | null;
  last: string;
}
export const goneSaid = (took: { title: string; language: string } | null): Gone => ({
  first: 'This lesson is no longer shipped, and its check went with it.',
  // The quotes go with the title, so that no line ends in one.
  took: took && { before: `Its ${took.language} lesson, `, title: `“${took.title}”`, after: ', took its place.' },
  last: 'You changed this one or put it back, so it is kept here as you left it.',
});

// The notice of the last update settled, by the notices it is in: it outlives the part that drew the update.
const settled = new WeakMap<Notices, number>();

/** Says an update was settled, with Undo, until it is closed or Undo is pressed. The notice of an update settled before goes, so they do not pile up. */
export function settledNotice(notices: Notices, text: string, back: () => void): number {
  const before = settled.get(notices);
  if (before !== undefined) notices.dismiss(before);
  const id = notices.add(text, { ms: 0, action: { label: 'Undo', run: back } });
  settled.set(notices, id);
  return id;
}
