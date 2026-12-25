// What a narrow page decides (narrow.tsx): when it is narrow, and which of its views is in front, as plain values held by narrow.test.ts.

/** The widest window the one column is laid out for; wider, the page is as it is on a desktop. */
export const NARROW = 760;
/** A phone on its side is wider than that, but too low for the columns side by side: it is laid out as one column too. */
export const NARROW_QUERY = `(max-width: ${NARROW}px), (pointer: coarse) and (max-height: 520px)`;

export type View = 'lesson' | 'output' | 'ask';

/** Which view is in front: Ask whenever its column is open, else the one chosen, and the lesson where Ask was chosen but is gone. */
export function viewShown(chosen: View, askOpen: boolean): View {
  if (askOpen) return 'ask';
  return chosen === 'ask' ? 'lesson' : chosen;
}

/** What pressing one of the foot's buttons does: which view is chosen, and whether Ask's column is to open or close for it. */
export function pressed(view: View, askOpen: boolean): { chosen: View; ask: 'open' | 'close' | null } {
  if (view === 'ask') return { chosen: 'ask', ask: askOpen ? null : 'open' };
  return { chosen: view, ask: askOpen ? 'close' : null };
}

