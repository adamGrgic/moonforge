// How a panel is opened and closed on the page, and Ask's coming and going: on the page the tree and the column beside the lesson are
// not tabs of their own, the lesson is shown in the tab in front, the last tab of the page stays, and Ask slides in from the right and
// out again however it is opened or closed.

import { groupOf } from '../../moonglass/src/core/dock.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { durationsOf } from '../../moonglass/src/core/presence.ts';
import { motionNow } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { HALL_PANELS } from './hall/stand.ts';
import { homed } from './homes.ts';
import { info, places as homes } from './info.ts';
import { besideFor, closable, openOnPage, PAGE_PANELS } from './page.ts';
import type { PageTabs } from './pagetabs.tsx';
import type { PageFocus } from './pageview.tsx';
import { lessonStays } from './stays.ts';

export interface OpeningOn {
  app: MoonGlass;
  bench: Bench;
  focus: PageFocus;
  paged: () => boolean;
  /** Whether one panel is seen alone, in a window of its own: then nothing is opened or closed there. */
  see: boolean;
  say: (words: string) => void;
  tabbing: () => PageTabs;
  /** The page of the lesson in front, where it is drawn. */
  pageNow: () => HTMLElement | null;
}

export function pageOpening(on: OpeningOn): { openAsk: () => void; closeAsk: () => void; askGoing: () => boolean } {
  const { app, bench, focus, paged, say, pageNow } = on;
  /** While Ask slides out, closing it again does nothing more; it goes at the end of its slide. Opening it again then (its button,
   *  its keys) takes the slide back, and Ask stays. */
  let askGoing = false;
  let leaving: Animation | null = null;
  // However a closed panel is opened again (its key, the Window menu, the palette, the +), it stands where it stood.
  const opens = app.openView.bind(app);
  app.openView = (id) => {
    if (id === 'ask' && leaving) {
      leaving.cancel();
      leaving = null;
      askGoing = false;
      return;
    }
    if (paged()) {
      // On the page the tree is the lesson's, and what a piece comes to is a tab of the column beside it.
      const beside = besideFor(id);
      if (beside) return void (focus.pick(beside), app.openView('notebook'));
      // The tree is in every tab of the page.
      if (id === 'lesson' || id === 'projects' || id === 'contents') return;
      // The lesson that is open is shown in the tab in front, which holds it; with a widget in front, in the tab last in front.
      if (id === 'notebook' && on.tabbing().show()) return;
    }
    const place = [...info.panels, ...HALL_PANELS, ...PAGE_PANELS].find((one) => one.id === id)?.home;
    const back = paged() && id === 'ask' && !groupOf(app.dock.root, 'ask') ? keepPage() : null;
    if (paged()) app.setDock((was) => openOnPage(was, id));
    else if (place) app.setDock((was) => homed(was, id, place, homes(bench.code?.kind === 'recipe')));
    opens(id);
    back?.();
  };
  const lesson = () => pageNow()?.querySelector<HTMLElement>('.pg-main > .nb') ?? null;
  const stays = lessonStays({ lesson, which: () => bench.lesson?.id ?? null });
  /** Ask coming or going puts the page in a split of the dock or takes it out of one, and the dock draws the page anew there: where
   *  it was scrolled and the cell in focus are put back, and what of it began to fade in as it was drawn anew is ended at once,
   *  before it is painted, so that only Ask moves. Called before the dock changes; what it gives back, after. In a small window, where the
   *  lesson's width is another by then, it is put back by its paragraph (stays.ts), and else by its pixels. A tab that has only just come
   *  to the front, as one chosen over Ask where nothing moves, is not yet back where it was left: what is kept is where it is due. */
  function keepPage(): () => void {
    const due = on.tabbing().back();
    if (!due) stays.keep();
    const top = lesson()?.scrollTop ?? 0;
    const cell = focus.chosen;
    return () =>
      requestAnimationFrame(() => {
        for (const one of document.getAnimations()) {
          const target = (one.effect as KeyframeEffect | null)?.target;
          if (one instanceof CSSAnimation && one.animationName === 'mg-presence-fade-in' && target instanceof Element && target.closest('.mg-workbench') && !target.closest('[data-group="ask"]')) one.finish();
        }
        if (due) {
          lesson()?.scrollTo({ top: due.scroll });
          if (due.cell !== null) focus.back(due.cell);
          return;
        }
        if (!stays.put()) lesson()?.scrollTo({ top });
        if (cell !== null) focus.hold(cell);
      });
  }
  if (on.see) app.openView = () => {};
  const closes = app.closeTab.bind(app);
  if (on.see) app.closeTab = () => false;
  else
    app.closeTab = (id) => {
      // However Ask is closed on the page (its button, a key, the palette, the Widgets menu), it slides out first, and only then goes.
      if (paged() && id === 'ask' && !askGoing && groupOf(app.dock.root, 'ask')) return (closeAsk(), true);
      if (paged() && !closable(app.dock, id)) return (say('The last tab stays open'), false);
      const done = closes(id);
      if (done) on.tabbing().closed(id);
      return done;
    };
  app.toggleView = (id) => void (groupOf(app.dock.root, id) ? app.closeTab(id) : app.openView(id));
  /** Ask on the page fades out where it stands before its column goes, for as long as the kit has a thing leave: at once with calm motion. */
  // Ask slides in from the right as it opens, the page giving up its room with it, and out again as it closes (app.css), as long as
  // the kit has a thing come and leave; the keyboard goes into it, and back where it was as it goes.
  let askFrom: HTMLElement | null = null;
  const openAsk = () => {
    askFrom = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    app.run('ask.open');
    requestAnimationFrame(() => document.querySelector<HTMLElement>('.pg-ask textarea')?.focus());
  };
  // Its column is closed by an animation of its own (the Web Animations API), not a class: what the dock draws again while it goes
  // (as an agent's answer comes in, or a button is pressed) keeps an animation, where a class put on its group would be drawn away
  // and Ask would vanish at once. The page beside it takes its room back on the same curve, and the group goes once it has.
  function closeAsk(): void {
    if (askGoing) return;
    const part = document.querySelector<HTMLElement>('.mg-group[data-group="ask"]')?.parentElement ?? null;
    const calm = motionNow().calm || motionNow().tier === 'flat';
    const root = getComputedStyle(document.documentElement);
    // Read as the kit reads its tokens: the browser may give `.18s` for 180 ms.
    const leaves = calm || !part ? 0 : durationsOf(null, root.getPropertyValue('--mg-motion-leave')).leave;
    const gone = () => {
      askGoing = true;
      const back = keepPage();
      app.closeTab('ask');
      back();
      askGoing = false;
      if (askFrom?.isConnected) askFrom.focus();
      askFrom = null;
    };
    if (!leaves || !part) return gone();
    askGoing = true;
    // Before the page takes its room back, which changes the lesson's width from the first frame on.
    stays.keep();
    const width = part.getBoundingClientRect().width;
    const still = { flexGrow: 0, flexShrink: 0 };
    const going = part.animate([{ ...still, flexBasis: `${width}px` }, { ...still, flexBasis: '0px' }], { duration: leaves, easing: root.getPropertyValue('--mg-motion-ease-leave').trim() || 'ease-in', fill: 'forwards' });
    leaving = going;
    // Gone at the end of its slide, unless it was opened again meanwhile (`openAsk`), which cancels the slide.
    void going.finished.then(
      () => ((leaving = null), (askGoing = false), gone()),
      () => undefined,
    );
  }
  // Esc in Ask closes it, as a drawer is closed, where nothing open inside it (a picker, a menu) takes the key first.
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || !paged()) return;
    if (!(event.target as Element | null)?.closest?.('.mg-group[data-group="ask"]')) return;
    if (document.querySelector('.mg-menu-layer, .mg-popup, .mg-dialog-head')) return;
    event.preventDefault();
    closeAsk();
  });
  return { openAsk, closeAsk, askGoing: () => askGoing };
}
