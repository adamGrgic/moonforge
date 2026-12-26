// The page's tabs put to work: each holds a lesson of its own (tabbed.ts says how every change of them goes), the bench has the one
// of the tab in front open, and going to another tab opens its lesson as it was left. This file only does what tabbed.ts decides,
// and draws what it holds; nothing here waits on a frame or a timer for the tabs to come right.

import type { ComponentChildren, ComponentType, JSX } from 'preact';
import { useEffect } from 'preact/hooks';
import { activate, groupOf, open as openIn, views as shownIn } from '../../moonglass/src/core/dock.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { type Held, isPageTab, pagesOf } from './page.ts';
import type { PageFocus } from './pageview.tsx';
import type { Places } from './places.ts';
import { added, arriving, closed, heldLessons, holds, left, opened, started, TABBED, tabsSaid, titleOf, type Open, type Tabs } from './tabbed.ts';

interface Kept {
  read(key: string): string | null;
  write(key: string, value: string): void;
}

export interface TabsOn {
  app: MoonGlass;
  bench: Bench;
  places: Places;
  focus: PageFocus;
  kept: Kept;
  /** The tabs as kept, read once as the page started (tabbed.ts, `keptTabs`). */
  tabs: Tabs;
  /** Whether the lesson is one page; with the panels as they were there are no tabs of the page. */
  paged: () => boolean;
  /** A lesson opened, as a press in the tree opens it. */
  reveal: (id: string) => void;
  /** The index's level, and its change. */
  level: () => 'all' | 'project';
  toLevel: (level: 'all' | 'project') => void;
  /** A tab's view titled anew, the first tab's by its own panel. */
  titled: (id: string, title: string) => void;
  /** What a tab of the page draws round what it holds (the tree at its left), and what it holds: its lesson's page, or nothing yet. */
  Paged: ComponentType<{ id: string; draw: ComponentType }>;
  lessonPage: () => JSX.Element;
}

export interface PageTabs {
  /** The tab of the page in front, where one is: none beside the panels, or with a widget in front among the page's tabs. */
  front: () => string | null;
  /** The tab last in front, as it was gone from: where the lesson is shown again with a widget in front. */
  last: () => string | null;
  /** Whether the tab holds no lesson yet. */
  blank: (tab: string) => boolean;
  /** The lessons held in the tabs, by part and id. */
  held: () => ReturnType<typeof heldLessons>;
  listen: (heard: () => void) => () => void;
  /** A blank tab more, in front. */
  add: () => void;
  /** A tab closed: what it held is let go. */
  closed: (tab: string) => void;
  /** What a tab's view draws, the same drawing each time for the same tab. */
  drawing: (tab: string) => ComponentType;
  /** Round the page of the tab in front: puts it back where the tab was left once its lesson is drawn. */
  Placed: ComponentType<{ children: ComponentChildren }>;
  /** The tabs as they are kept. */
  now: () => Tabs;
}

export function pageTabs(on: TabsOn): PageTabs {
  const { app, bench, places, focus, kept, paged } = on;
  let tabs = on.tabs;
  const heard = new Set<() => void>();
  const keep = (next: Tabs) => {
    if (next === tabs) return;
    tabs = next;
    kept.write(TABBED, tabsSaid(tabs));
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
  const scrollerOf = (tab: string) => document.getElementById(`view-${tab}`)?.querySelector<HTMLElement>('.pg-main > .nb') ?? null;

  // Each tab's drawing is made once and kept by its id: a new one each time would have Preact draw the whole notebook again, and the
  // caret, what is being typed, its undo and the steppers would go with it. A new title is given to the same drawing.
  const drawn = new Map<string, ComponentType>();
  const blankPage = () => (
    <div class="pg-blank">
      <p>Open a lesson from the tree, and it opens in this tab.</p>
    </div>
  );
  const drawing = (tab: string): ComponentType => {
    let one = drawn.get(tab);
    if (!one) {
      const draw = () => (tabs.held[tab] ? (front() === tab ? on.lessonPage() : null) : blankPage());
      const Paged = on.Paged;
      one = () => <Paged id={tab} draw={draw} />;
      drawn.set(tab, one);
    }
    return one;
  };
  const view = (tab: string, title: string) => app.views.add({ id: tab, title, home: 'code', body: { kind: 'custom', component: drawing(tab) } });
  const retitle = (tab: string) => {
    const name = titleOf(tabs, tab, openNow()?.name ?? 'Lesson');
    if (tab === 'notebook') on.titled('notebook', name);
    else if (app.views.get(tab)?.title !== name) view(tab, name);
  };
  for (const tab of tabs.blanks) view(tab, tabs.held[tab]?.name || 'New tab');

  const leave = (tab: string) => keep(left(tabs, tab, openNow(), { scroll: scrollerOf(tab)?.scrollTop ?? null, cell: focus.mark }));

  // Going to a tab's own lesson as it comes to the front is not opening one there: while it is opened, the bench's news is not heard.
  let opening = false;
  /** Where the tab come to the front is to be put back to, once its lesson is drawn. */
  let back: { tab: string; scroll: number; cell: Held['cell'] } | null = null;
  const arrive = (tab: string) => {
    const asked = arriving(tabs, tab, openNow());
    back = asked.back ? { tab, ...asked.back } : null;
    if (on.level() !== asked.level) on.toLevel(asked.level);
    if (asked.open) {
      opening = true;
      try {
        if (places.part.id !== asked.open.part) places.goTo(asked.open.part);
        on.reveal(asked.open.lesson);
      } finally {
        opening = false;
      }
    }
    retitle(tab);
  };

  // Until the page has started (below), the layout is not yet the one kept, and a lesson the bench opens of itself is no tab's choice.
  let ready = false;
  let last = front();
  app.listen(() => {
    if (!ready) return;
    const tab = front();
    if (tab === last) return;
    if (last) leave(last);
    last = tab;
    if (tab) arrive(tab);
  });
  // A lesson opened in the tab in front is that tab's, unless another tab holds it already: then that one is gone to, once what
  // opened it has been told to all who hear the bench.
  bench.listen(() => {
    const tab = front();
    const now = openNow();
    if (!ready || !tab || !now || opening) return;
    const { tabs: next, goTo } = opened(tabs, tab, now);
    if (goTo) return void (groupOf(app.dock.root, goTo) && queueMicrotask(() => app.setDock((was) => activate(was, goTo))));
    const fresh = !holds(tabs, tab, now);
    keep(next);
    if (fresh) back = null;
    retitle(tab);
  });
  // Where the tab in front was left is kept as its cell in focus changes, as it is gone from, as its page stops scrolling and as the
  // page is let go of: a reload finds it there. Where the browser does not say a scroll has ended, it is kept a quarter of a second
  // after the last, so that a scroll is not written at every step of it.
  focus.listen(() => last && leave(last));
  const going = () => last && leave(last);
  let settling: ReturnType<typeof setTimeout> | undefined;
  const ends = 'onscrollend' in window;
  document.addEventListener(ends ? 'scrollend' : 'scroll', (event) => {
    if (!last || !(event.target as Element).matches?.('.pg-main > .nb')) return;
    if (ends) return going();
    clearTimeout(settling);
    settling = setTimeout(going, 250);
  }, true);
  addEventListener('pagehide', going);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && going());

  // As it starts, once the template has put back the layout it kept (after its parts, in the same turn), the tab in front shows its
  // own lesson; the first tab holds the lesson open where it holds none yet.
  queueMicrotask(() => {
    ready = true;
    last = front();
    if (!paged()) return;
    const shown = pagesOf(app.dock)?.tabs ?? [];
    keep(started(tabs, shown, openNow()));
    for (const tab of shown) if (isPageTab(tab)) retitle(tab);
    last = front();
    if (last) arrive(last);
  });

  /** Round the page of the tab in front: once its own lesson is drawn there, and after the notebook has done what it does as a lesson
   *  comes (its effects run before this one's, as a child's do), the page is put back where the tab was left. */
  function Placed({ children }: { children: ComponentChildren }) {
    useHeard(bench.listen);
    useHeard((one) => app.listen(one));
    useEffect(() => {
      if (!back || front() !== back.tab || !holds(tabs, back.tab, openNow())) return;
      const { tab, scroll, cell } = back;
      const page = scrollerOf(tab);
      if (!page) return;
      back = null;
      page.scrollTo({ top: scroll });
      if (cell !== null) focus.back(cell);
    });
    return <>{children}</>;
  }

  return {
    front,
    last: () => last,
    blank: (tab) => !tabs.held[tab],
    held: () => heldLessons(tabs),
    listen: (one) => (heard.add(one), () => void heard.delete(one)),
    add: () => {
      const { tabs: next, id } = added(tabs, shownIn(app.dock.root));
      view(id, 'New tab');
      keep(next);
      app.setDock((was) => openIn(was, id, pagesOf(was)?.id));
    },
    closed: (tab) => keep(closed(tabs, tab)),
    drawing,
    Placed,
    now: () => tabs,
  };
}
