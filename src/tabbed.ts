// The page's tabs as plain values: which tabs were opened by their +, what lesson each holds, and how it was left. Every change of
// them is a function here, given what is so and giving what follows, so that the page only does and draws what these say.
//
// What is kept is one record (`TABBED`). Before it there were two, the lessons the tabs held and the blank tabs opened; they are
// carried into it once, where it is not there yet, and not read again.

import { blanksIn, type Held, heldIn, holderOf, isBlank, isPageTab, nextBlank } from './page.ts';

export const TABBED = 'moonforge.tabbed';
/** The two records the tabs were kept in before `TABBED`: read once, to carry what they held into it. */
export const WAS = { held: 'moonforge.tabs', blanks: 'moonforge.blanks' } as const;

/** The tabs of the page: the blank ones opened by +, each kept by its id until it is closed, and the lesson each tab holds. A tab
 *  with no entry in `held` is blank; the first tab, the notebook's own, is not among `blanks` and is never closed. */
export interface Tabs {
  blanks: readonly string[];
  held: Readonly<Record<string, Held>>;
}

/** A lesson as the bench has it open: by its part and its id, with the name its tab is titled by. */
export interface Open {
  part: string;
  lesson: string;
  name: string;
}

export const NONE: Tabs = { blanks: [], held: {} };

/** The tabs kept, read as they were written: what is not whole is left out, and a record that cannot be read is none. */
export function tabsIn(said: string | null): Tabs {
  try {
    const all = JSON.parse(said ?? 'null') as unknown;
    if (!all || typeof all !== 'object' || Array.isArray(all)) return NONE;
    const { blanks, held } = all as { blanks?: unknown; held?: unknown };
    return { blanks: blanksIn(JSON.stringify(blanks ?? [])), held: heldIn(JSON.stringify(held ?? {})) };
  } catch {
    return NONE;
  }
}

export const tabsSaid = (tabs: Tabs): string => JSON.stringify({ blanks: tabs.blanks, held: tabs.held });

/** The tabs as they are kept, carried once from the two records of before where there is no `TABBED` yet: `carried` says whether
 *  that was so, and the record is then to be written. */
export function tabsKept(read: (key: string) => string | null): { tabs: Tabs; carried: boolean } {
  const now = read(TABBED);
  if (now !== null) return { tabs: tabsIn(now), carried: false };
  const before = read(WAS.held) !== null || read(WAS.blanks) !== null;
  return { tabs: { blanks: blanksIn(read(WAS.blanks)), held: heldIn(read(WAS.held)) }, carried: before };
}

/** The tabs as kept, carried once into their one record where they were kept in two before, which is then written: read as the page
 *  starts, before its layout, which may have blank tabs in it. */
export function keptTabs(kept: { read(key: string): string | null; write(key: string, value: string): void }): Tabs {
  const { tabs, carried } = tabsKept((key) => kept.read(key));
  if (carried) kept.write(TABBED, tabsSaid(tabs));
  return tabs;
}

/** Whether a tab holds the lesson that is open. */
export const holds = (tabs: Tabs, tab: string, now: Pick<Open, 'part' | 'lesson'> | null): boolean =>
  !!now && tabs.held[tab]?.part === now.part && tabs.held[tab]?.lesson === now.lesson;

/** The tab that holds the lesson that is open, where one does. */
export const holderIn = (tabs: Tabs, now: Pick<Open, 'part' | 'lesson'> | null): string | null => (now ? holderOf(tabs.held, now.part, now.lesson) : null);

/** What the page is headed by where nothing is open in the place one is in (notebookview.tsx), and its tab is titled by. */
export const NOTHING = 'Nothing here yet';

/** A tab's title: its lesson's name; the first tab with none yet, what its page is headed by; a blank one says so. A tab in front in a
 *  place with no lesson open (`bare`) shows that place and not the lesson it holds: it is titled as its page is headed. */
export const titleOf = (tabs: Tabs, tab: string, headed: string, bare = false): string => {
  const held = tabs.held[tab];
  return held && bare ? headed : held?.name || (tab === 'notebook' ? headed : 'New tab');
};

/** A blank tab more, after every one there is and every view that is shown: its id, and the tabs with it. */
export function added(tabs: Tabs, shown: readonly string[]): { tabs: Tabs; id: string } {
  const id = nextBlank([...tabs.blanks, ...shown]);
  return { tabs: { ...tabs, blanks: [...tabs.blanks, id] }, id };
}

/** A tab closed: neither blank nor holding anything after. */
export function closed(tabs: Tabs, tab: string): Tabs {
  if (!tabs.blanks.includes(tab) && !tabs.held[tab]) return tabs;
  return { blanks: tabs.blanks.filter((one) => one !== tab), held: without(tabs.held, tab) };
}

/** What a lesson opened in the tab in front comes to. The tab that holds it is retitled where its name changed; where another tab
 *  holds it, that tab is gone to (`goTo`) and this one keeps its own; else this tab holds it now, from its top, or as it `was` left where
 *  that is of this very lesson. */
export function opened(tabs: Tabs, tab: string, now: Open, was: Held | null = null): { tabs: Tabs; goTo: string | null } {
  const mine = tabs.held[tab];
  if (mine && holds(tabs, tab, now)) return { tabs: mine.name === now.name ? tabs : { ...tabs, held: { ...tabs.held, [tab]: { ...mine, name: now.name } } }, goTo: null };
  const other = holderOf(tabs.held, now.part, now.lesson, tab);
  if (other) return { tabs, goTo: other };
  const at = was?.part === now.part && was.lesson === now.lesson ? { scroll: was.scroll, cell: was.cell } : { scroll: 0, cell: null };
  return { tabs: { ...tabs, held: { ...tabs.held, [tab]: { ...now, ...at } } }, goTo: null };
}

/** Where a tab was left: how far its page is scrolled and the cell in focus, kept only while it still shows its own lesson. */
export function left(tabs: Tabs, tab: string, now: Pick<Open, 'part' | 'lesson'> | null, at: { scroll: number | null; cell: Held['cell'] }): Tabs {
  const one = tabs.held[tab];
  if (!one || !holds(tabs, tab, now)) return tabs;
  const scroll = at.scroll ?? one.scroll;
  if (scroll === one.scroll && at.cell === one.cell) return tabs;
  return { ...tabs, held: { ...tabs.held, [tab]: { ...one, scroll, cell: at.cell } } };
}

/** What a tab come to the front asks for: the lesson to open, where it does not show its own already; the index's level (a blank
 *  tab's is the top, one with a lesson its project's); and where its page is put back to once its lesson is drawn. */
export function arriving(tabs: Tabs, tab: string, now: Pick<Open, 'part' | 'lesson'> | null): { open: Pick<Open, 'part' | 'lesson'> | null; level: 'all' | 'project'; back: { scroll: number; cell: Held['cell'] } | null } {
  const one = tabs.held[tab];
  if (!one) return { open: null, level: 'all', back: null };
  return { open: holds(tabs, tab, now) ? null : { part: one.part, lesson: one.lesson }, level: 'project', back: { scroll: one.scroll, cell: one.cell } };
}

/** The tabs as the page starts with the tabs its layout has: what tabs no longer there held is let go (the layout is this browser's,
 *  and another's tabs are not among it), and the first tab holds the lesson open where it holds none yet. */
export function started(tabs: Tabs, shown: readonly string[], now: Open | null): Tabs {
  const kept = Object.fromEntries(Object.entries(tabs.held).filter(([tab]) => shown.includes(tab)));
  const held = !kept.notebook && now && shown.includes('notebook') ? { ...kept, notebook: { ...now, scroll: 0, cell: null } } : kept;
  const blanks = tabs.blanks.filter((one) => isBlank(one));
  const same = Object.keys(held).length === Object.keys(tabs.held).length && Object.entries(held).every(([tab, one]) => tabs.held[tab] === one);
  return same && blanks.length === tabs.blanks.length ? tabs : { blanks, held };
}

/** The tabs with another lesson in the place of one they hold, as an update has it (places.ts): `instead` answers it for a part and a
 *  lesson, or null where the tab keeps its own. It is read from its top. */
export function replaced(tabs: Tabs, instead: (part: string, lesson: string) => Open | null): Tabs {
  const all = Object.entries(tabs.held).map(([tab, one]) => [tab, one, instead(one.part, one.lesson)] as const);
  return all.some(([, , now]) => now) ? { ...tabs, held: Object.fromEntries(all.map(([tab, one, now]) => [tab, now ? { ...now, scroll: 0, cell: null } : one])) } : tabs;
}

/** The tabs of the page among those shown, in their order: the first tab and the blank ones. */
export const pageTabsOf = (shown: readonly string[]): string[] => shown.filter(isPageTab);

/** The lessons the tabs show, by part and id, for the index to mark: each tab's own, but that of the tab in front (`tab`, or the one under
 *  a widget there) only where it is the lesson in front (`now`). With something else there, the tab holds its lesson and does not show it. */
export const shownLessons = (tabs: Tabs, tab: string | null, now: Pick<Open, 'part' | 'lesson'> | null): Array<Pick<Held, 'part' | 'lesson'>> =>
  Object.entries(tabs.held).filter(([one]) => one !== tab || holds(tabs, one, now)).map(([, { part, lesson }]) => ({ part, lesson }));

const without = <T,>(all: Readonly<Record<string, T>>, key: string): Record<string, T> => Object.fromEntries(Object.entries(all).filter(([one]) => one !== key));
