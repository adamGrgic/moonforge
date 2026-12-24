// The window round the page: the band under its tabs with a cut where the chosen tab stands, the row's empty part moving the desktop
// window, the index folded away to the left and back, and what a layout kept from before is given again as it starts.

import { fold as foldGroup, groupOf, groups, withStrip } from '../../moonglass/src/core/dock.ts';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { pagesOf } from './page.ts';

export interface ChromeOn {
  app: MoonGlass;
  kept: { read(key: string): string | null; write(key: string, value: string): void };
  bind: (map: Record<string, string>, context?: string) => void;
  paged: () => boolean;
  /** Whether one panel is seen alone, in a window of its own: then nothing of the page is put back as it starts. */
  see: boolean;
}

export function pageChrome(on: ChromeOn): void {
  const { app, kept, bind, paged } = on;
  // Where each row's chosen tab is, for the band's cut (app.css): told while the gliding mark moves, and as rows change or scroll.
  let gliding = 0;
  const placeCuts = () => {
    for (const row of document.querySelectorAll<HTMLElement>('.mg-workbench .mg-tabbar .mg-tabs')) {
      const mark = row.querySelector<HTMLElement>(':scope > .mg-tab-mark');
      const at = mark?.getBoundingClientRect();
      const box = row.getBoundingClientRect();
      if (!at || !at.width) continue;
      row.style.setProperty('--mf-mark-x', `${at.left - box.left}px`);
      row.style.setProperty('--mf-mark-y', `${at.top - box.top}px`);
      row.style.setProperty('--mf-mark-w', `${at.width}px`);
      row.style.setProperty('--mf-mark-h', `${at.height}px`);
    }
  };
  const followCuts = () => {
    const until = performance.now() + 400;
    cancelAnimationFrame(gliding);
    const frame = () => (placeCuts(), performance.now() < until && (gliding = requestAnimationFrame(frame)));
    gliding = requestAnimationFrame(frame);
  };
  app.listen(followCuts);
  addEventListener('resize', followCuts);
  document.addEventListener('scroll', (event) => (event.target as Element).matches?.('.mg-tabs') && placeCuts(), true);
  followCuts();
  // On the page its tabs are the top of the window: the row's empty part moves the desktop window, as its bar did.
  const dragged = () => {
    const pages = paged() ? pagesOf(app.dock) : null;
    document.querySelectorAll('.mg-tabbar[data-drag-region]').forEach((one) => one.removeAttribute('data-drag-region'));
    if (pages) document.querySelector(`[data-group="${CSS.escape(pages.id)}"] > .mg-tabbar`)?.setAttribute('data-drag-region', '');
  };
  app.listen(() => requestAnimationFrame(dragged));
  requestAnimationFrame(dragged);
  // On the page Ctrl+\ folds the index away to the left and back, with a slide, and the page is never folded itself: the kit's own
  // fold is kept for the panels as they were. Which way the index stands is kept.
  const INDEX = 'moonforge.index';
  const markIndex = () => (paged() && kept.read(INDEX) === 'folded' ? (document.documentElement.dataset.index = 'folded') : delete document.documentElement.dataset.index);
  markIndex();
  app.commands.add({ id: 'layout.index', name: 'Fold or unfold the index', run: () => {
    if (!paged()) return app.run('panel.fold');
    kept.write(INDEX, kept.read(INDEX) === 'folded' ? 'open' : 'folded');
    markIndex();
  } });
  bind({ 'mod+\\': 'layout.index' });
  const folds = app.commands.get('panel.fold');
  if (folds) app.commands.add({ ...folds, run: () => (paged() ? app.run('layout.index') : folds.run()) });
  // A page folded by the kit's own fold before it was the index's comes back as it starts.
  if (!on.see)
    requestAnimationFrame(() => {
      if (!paged()) return;
      for (const one of groups(app.dock.root)) if (one.folded) app.setDock((was) => foldGroup(was, one.id, false));
    });
  // A layout kept is read back without what says a group has no tab strip: the page's tree and Ask are given theirs again.
  if (!on.see)
    requestAnimationFrame(() => {
      if (!paged()) return;
      for (const id of ['ask']) {
        const holder = groupOf(app.dock.root, id);
        if (holder && holder.tabs.length === 1 && holder.strip !== false) app.setDock((was) => withStrip(was, holder.id, false));
      }
    });
}
