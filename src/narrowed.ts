// What a narrow page decides (narrow.tsx): when it is narrow, which of its views is in front, and that Ask is seen while it is that one,
// with nothing drawn, held by narrow.test.ts.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';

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

export interface AskSeenOn {
  app: Pick<MoonGlass, 'away' | 'shownAway' | 'showAway' | 'listen'>;
  /** Whether Ask is the view in front of a narrow page. */
  inFront: () => boolean;
  /** Whether what was done last is a press of Esc. */
  escaped: () => boolean;
  /** Closes Ask, and puts the lesson in front. */
  leave: () => void;
}

/**
 * Keeps Ask seen while it is the view in front. Where the dock has no room for its column the kit puts it away to a strip, and shows it
 * in a drawer only once it is opened: as a page is opened with Ask in its dock, or a window made narrow, the drawer is shown here. The
 * kit takes the drawer back on Esc in it, and on a second press on what opened it, and leaves Ask in the dock: here Esc closes Ask, as
 * on a wide page, and a second press leaves it where it is. What it gives back shows the drawer where it is due, for a window that has
 * become narrow with nothing of the dock changed.
 */
export function keepsAskSeen({ app, inFront, escaped, leave }: AskSeenOn): () => void {
  /** The split whose drawer Ask is shown in; none where Ask has a column, or is not in front. */
  const drawer = () => (inFront() ? app.away.get('ask') : undefined);
  const shows = app.showAway.bind(app);
  app.showAway = (split, view) => {
    if (split !== null || drawer() === undefined || app.shownAway !== drawer()) return shows(split, view);
    if (escaped()) leave();
  };
  const show = () => {
    const split = drawer();
    if (split !== undefined && app.shownAway !== split) shows(split);
  };
  app.listen(show);
  return show;
}
