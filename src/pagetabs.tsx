// The page's tabs drawn: each holds a lesson of its own, the bench has the one of the tab in front open, and going to another tab opens
// its lesson as it was left. tabbed.ts says how every change of them goes and tabbing.ts does it; this file draws what they hold, and
// says where each page is scrolled.

import type { ComponentChildren, ComponentType, JSX } from 'preact';
import { useEffect } from 'preact/hooks';
import { open as openIn, views as shownIn } from '../../moonglass/src/core/dock.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { pagesOf } from './page.ts';
import type { PageFocus } from './pageview.tsx';
import type { Places } from './places.ts';
import { added, closed, heldLessons, type Tabs } from './tabbed.ts';
import { type Tabbing, tabbingOn } from './tabbing.ts';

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

export interface PageTabs extends Pick<Tabbing, 'front' | 'show' | 'returning' | 'listen'> {
  /** Whether the tab holds no lesson yet. */
  blank: (tab: string) => boolean;
  /** The lessons held in the tabs, by part and id. */
  held: () => ReturnType<typeof heldLessons>;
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
  const { app, bench, places, focus, kept, paged, reveal, level, toLevel } = on;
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
      const draw = () => (work.now().held[tab] ? (work.front() === tab ? on.lessonPage() : null) : blankPage());
      const Paged = on.Paged;
      one = () => <Paged id={tab} draw={draw} />;
      drawn.set(tab, one);
    }
    return one;
  };
  const view = (tab: string, title: string) => app.views.add({ id: tab, title, home: 'code', body: { kind: 'custom', component: drawing(tab) } });
  const titled = (tab: string, name: string) => {
    if (tab === 'notebook') on.titled('notebook', name);
    else if (app.views.get(tab)?.title !== name) view(tab, name);
  };
  const standing = (tab: string) => ({ scroll: scrollerOf(tab)?.scrollTop ?? null, cell: focus.mark });
  const work = tabbingOn({ app, bench, places, kept, tabs: on.tabs, paged, reveal, level, toLevel, titled, standing });
  for (const tab of on.tabs.blanks) view(tab, on.tabs.held[tab]?.name || 'New tab');

  // Where the tab in front was left is kept as its cell in focus changes, as it is gone from, as its page stops scrolling and as the
  // page is let go of: a reload finds it there. Where the browser does not say a scroll has ended, it is kept a quarter of a second
  // after the last, so that a scroll is not written at every step of it.
  const going = work.leaving;
  focus.listen(going);
  let settling: ReturnType<typeof setTimeout> | undefined;
  const ends = 'onscrollend' in window;
  document.addEventListener(ends ? 'scrollend' : 'scroll', (event) => {
    if (!work.front() || !(event.target as Element).matches?.('.pg-main > .nb')) return;
    if (ends) return going();
    clearTimeout(settling);
    settling = setTimeout(going, 250);
  }, true);
  addEventListener('pagehide', going);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && going());

  // As it starts, once the template has put back the layout it kept (after its parts, in the same turn).
  queueMicrotask(work.start);

  /** Round the page of the tab in front: once its own lesson is drawn there, and after the notebook has done what it does as a lesson
   *  comes (its effects run before this one's, as a child's do), the page is put back where the tab was left. */
  function Placed({ children }: { children: ComponentChildren }) {
    useHeard(bench.listen);
    useHeard((one) => app.listen(one));
    useEffect(() => {
      const back = work.back();
      const page = back && scrollerOf(back.tab);
      if (!back || !page) return;
      work.placed();
      page.scrollTo({ top: back.scroll });
      if (back.cell !== null) focus.back(back.cell);
    });
    return <>{children}</>;
  }

  return {
    front: work.front,
    show: work.show,
    returning: work.returning,
    listen: work.listen,
    blank: (tab) => !work.now().held[tab],
    held: () => heldLessons(work.now()),
    add: () => {
      const { tabs: next, id } = added(work.now(), shownIn(app.dock.root));
      view(id, 'New tab');
      work.keep(next);
      app.setDock((was) => openIn(was, id, pagesOf(was)?.id));
    },
    closed: (tab) => work.keep(closed(work.now(), tab)),
    drawing,
    Placed,
    now: work.now,
  };
}
