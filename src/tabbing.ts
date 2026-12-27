// The page's tabs at work, with nothing drawn: which lesson the bench opens as a tab comes to the front, and which tab takes a lesson
// that is opened. tabbed.ts says how each change of the tabs goes, and pagetabs.tsx draws what they hold. It is apart from what is
// drawn so that its tests put it to work as the page does. Nothing here waits on a frame or a timer.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { activate, groupOf } from '../../moonglass/src/core/dock.ts';
import type { Bench } from './bench.ts';
import { type Held, isPageTab, pagesOf } from './page.ts';
import type { Places } from './places.ts';
import { arriving, holderIn, holds, left, opened, started, TABBED, tabsSaid, titleOf, type Open, type Tabs } from './tabbed.ts';

export interface TabbingOn {
  app: Pick<MoonGlass, 'dock' | 'setDock' | 'listen'>;
  bench: Bench;
  places: Places;
  kept: { write(key: string, value: string): void };
  /** The tabs as kept, read once as the page started (tabbed.ts, `keptTabs`). */
  tabs: Tabs;
  /** Whether the lesson is one page; with the panels as they were there are no tabs of the page. */
  paged: () => boolean;
  /** A lesson opened, as a press in the tree opens it. */
  reveal: (id: string) => void;
  /** The index's level, and its change. */
  level: () => 'all' | 'project';
  toLevel: (level: 'all' | 'project') => void;
  /** A tab titled anew. */
  titled: (tab: string, name: string) => void;
  /** Where the page of a tab is now: how far it is scrolled, null where it is not drawn, and the cell in focus. */
  standing: (tab: string) => { scroll: number | null; cell: Held['cell'] };
}

export interface Tabbing {
  now: () => Tabs;
  keep: (next: Tabs) => void;
  listen: (heard: () => void) => () => void;
  /** The tab of the page in front, where one is: none beside the panels, or with a widget in front among the page's tabs. */
  front: () => string | null;
  /** Brings the lesson that is open to the front, where a widget is: in the tab last in front, or the one that holds it. False where
   *  the page has no tab to show it in. */
  show: () => boolean;
  /** Goes to another place, where it was left: a lesson that gave up its tab when that place was gone from is put back as it was. */
  returning: (go: () => void) => void;
  /** Where the tab in front was left is kept. */
  leaving: () => void;
  /** Where the page in front is to be put back to, once its lesson is drawn; asked until it is `placed`. */
  back: () => { tab: string; scroll: number; cell: Held['cell'] } | null;
  placed: () => void;
  /** Once the template has put back the layout it kept: until then a lesson the bench opens of itself is no tab's choice. */
  start: () => void;
}

export function tabbingOn(on: TabbingOn): Tabbing {
  const { app, bench, places, paged } = on;
  let tabs = on.tabs;
  const heard = new Set<() => void>();
  const keep = (next: Tabs) => {
    if (next === tabs) return;
    tabs = next;
    on.kept.write(TABBED, tabsSaid(tabs));
    heard.forEach((one) => one());
  };

  const front = (): string | null => {
    const pages = paged() ? pagesOf(app.dock) : null;
    return pages?.active && isPageTab(pages.active) ? pages.active : null;
  };
  /** The lesson the bench has open, by its part and its id: a lesson, or a folder seen as a notebook; with its name. */
  const openNow = (): Open | null => {
    const { folder, lesson, files } = bench.folder;
    const id = lesson?.id ?? folder?.id ?? null;
    return id ? { part: places.part.id, lesson: id, name: folder?.name ?? (lesson ? bench.tree.titleOf(lesson) : null) ?? files[0]?.name ?? 'Lesson' } : null;
  };
  /** Where the bench is, also in a part with no lesson in it. */
  const where = () => `${places.part.id} ${openNow()?.lesson ?? ''}`;
  const retitle = (tab: string) => on.titled(tab, titleOf(tabs, tab, openNow()?.name ?? 'Lesson'));
  const leave = (tab: string) => keep(left(tabs, tab, openNow(), on.standing(tab)));

  // Going to a tab's own lesson as it comes to the front is not opening one there: while it is opened, the bench's news is not heard.
  let opening = false;
  /** A tab brought to the front in a part with no lesson: it opens nothing, as its own lesson is somewhere else. */
  let bare: string | null = null;
  let back: { tab: string; scroll: number; cell: Held['cell'] } | null = null;
  const arrive = (tab: string) => {
    const asked = arriving(tabs, tab, openNow());
    const opens = bare === tab ? null : asked.open;
    back = asked.back && bare !== tab ? { tab, ...asked.back } : null;
    bare = null;
    if (on.level() !== asked.level) on.toLevel(asked.level);
    if (opens) {
      opening = true;
      try {
        if (places.part.id !== opens.part) places.goTo(opens.part);
        on.reveal(opens.lesson);
      } finally {
        opening = false;
      }
    }
    retitle(tab);
  };

  /** The lesson that gave up its tab to one of another part, by its part, as it was left. */
  const aside = new Map<string, Held>();
  let returns = false;
  /** The lesson that is open given to a tab, or to the one that holds it already: answers which has it. */
  const take = (tab: string, now: Open): string => {
    const mine = tabs.held[tab];
    const { tabs: next, goTo } = opened(tabs, tab, now, returns ? aside.get(now.part) : null);
    if (goTo) return goTo;
    if (mine && mine.part !== now.part) aside.set(mine.part, mine);
    keep(next);
    return tab;
  };

  let ready = false;
  /** The tab in front, none with a widget there; the one last in front, also then; and where the bench was as that was gone from. */
  let last = front();
  let before = last;
  let wasAt = '';
  app.listen(() => {
    if (!ready) return;
    const tab = front();
    if (tab === last) return;
    if (last) leave(last);
    last = tab;
    if (!tab) return void (wasAt = where());
    before = tab;
    arrive(tab);
  });
  // A lesson opened in the tab in front is that tab's, unless another tab holds it already: then that one is gone to, once what
  // opened it has been told to all who hear the bench. Where a widget has come to the front by then, as the hall does when its
  // workspace is chosen, it stays there, and that tab is the one under it.
  bench.listen(() => {
    const tab = front();
    const now = openNow();
    if (!ready || !tab || !now || opening) return;
    const fresh = !holds(tabs, tab, now);
    const to = take(tab, now);
    if (to !== tab) {
      if (groupOf(app.dock.root, to))
        queueMicrotask(() => {
          if (front()) app.setDock((was) => activate(was, to));
          else before = to;
        });
      return;
    }
    if (fresh) {
      const { scroll, cell } = tabs.held[tab]!;
      back = returns ? { tab, scroll, cell } : null;
    }
    retitle(tab);
  });

  return {
    now: () => tabs,
    keep,
    listen: (one) => (heard.add(one), () => void heard.delete(one)),
    front,
    show: () => {
      if (front()) return true;
      const shown = pagesOf(app.dock)?.tabs ?? [];
      const tab = shown.find((one) => one === before) ?? shown.find(isPageTab);
      if (!tab) return false;
      const now = openNow();
      // What was opened while the widget was in front is what is shown: only where nothing was does the tab show its own lesson again.
      const to = now && where() !== wasAt ? take(tab, now) : tab;
      if (!now) bare = to;
      app.setDock((was) => activate(was, to));
      return true;
    },
    returning: (go) => {
      returns = true;
      try {
        go();
      } finally {
        returns = false;
      }
    },
    leaving: () => void (last && leave(last)),
    back: () => (back && front() === back.tab && holds(tabs, back.tab, openNow()) ? back : null),
    placed: () => void (back = null),
    // The tab in front shows its own lesson; the first tab holds the lesson open where it holds none yet.
    start: () => {
      ready = true;
      last = front();
      wasAt = where();
      if (!paged()) return;
      const shown = pagesOf(app.dock)?.tabs ?? [];
      keep(started(tabs, shown, openNow()));
      for (const tab of shown) if (isPageTab(tab)) retitle(tab);
      last = front();
      before = last ?? holderIn(tabs, openNow());
      if (last) arrive(last);
    },
  };
}
