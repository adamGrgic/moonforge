// How long a notice with Undo stays: long enough to read slowly, or to look at what changed first.

/** How long every notice with Undo stays, in milliseconds, but a settled update's (below). The kit's own 7 seconds were too short. */
export const UNDO_MS = 20_000;

/** The part of the kit's notices used here: `add` gives the notice's id, `dismiss` takes it away (`ms: 0` stays until it is closed). */
export interface Notices {
  add(text: string, options: { ms: number; action: { label: string; run: () => void } }): number;
  dismiss(id: number): boolean;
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
  last: 'You changed this one, so it is kept here as you left it.',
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
