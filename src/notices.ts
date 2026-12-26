// How long a notice with Undo stays: long enough to read slowly, or to look at what changed first.

/** How long every notice with Undo stays, in milliseconds, but a settled update's (below). The kit's own 7 seconds were too short. */
export const UNDO_MS = 20_000;

/** The part of the kit's notices used here: `add` gives the notice's id, `dismiss` takes it away (`ms: 0` stays until it is closed). */
export interface Notices {
  add(text: string, options: { ms: number; action: { label: string; run: () => void } }): number;
  dismiss(id: number): boolean;
}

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
