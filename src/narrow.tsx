/**
 * The page on a narrow screen, such as a phone's: one column. The lesson's notebook fills the screen; the index is a drawer from the
 * left, opened from a button in the top band; what the piece in focus comes to (output, registers, the picture) and Ask are views of
 * their own, gone to from a bar along the foot. Nothing of it is drawn, and nothing changes, where the window is wider (narrow.css).
 *
 * What it keeps is on the page's root, as the rest of the page's look is: `data-mf-narrow` while the window is narrow, `data-mf-view`
 * for the view in front, and `data-mf-drawer` while the index is out.
 */

import { useEffect, useState } from 'preact/hooks';
import { Glyph } from '../../moonglass/src/preact/index.ts';
import { type AskSeenOn, keepsAskSeen, NARROW_QUERY, pressed, type View, viewShown } from './narrowed.ts';

export { NARROW, NARROW_QUERY } from './narrowed.ts';

export interface NarrowOn {
  app: AskSeenOn['app'];
  /** Whether the lesson is one page. */
  paged: () => boolean;
  /** Whether Ask is in the dock, and not on its way out of it. */
  askOpen: () => boolean;
  /** Whether Ask is on its way out: the page is drawn anew at the end of that. */
  askGoing: () => boolean;
  openAsk: () => void;
  closeAsk: () => void;
}

const root = () => document.documentElement;
let on: NarrowOn | null = null;
let chosen: View = 'lesson';
const heard = new Set<() => void>();
const said = () => heard.forEach((one) => one());
const isNarrowPage = () => !!on?.paged() && root().hasAttribute('data-mf-narrow');

function mark(): void {
  if (!root().hasAttribute('data-mf-narrow')) return void delete root().dataset.mfView;
  // Closed again, however it was opened, Ask gives way to the lesson.
  if (on?.askOpen()) chosen = 'ask';
  root().dataset.mfView = viewShown(chosen, !!on?.askOpen());
}

/** Puts a view in front, as its button at the foot does. */
function go(view: View): void {
  const { chosen: next, ask } = pressed(view, on!.askOpen());
  chosen = next;
  if (ask === 'open') on!.openAsk();
  if (ask === 'close') on!.closeAsk();
  mark();
  said();
}

/** What somebody chose is in the lesson's view, a lesson in the index or a tab in the row: on a narrow page that view comes to the front,
 *  from Ask and from Output. `then` is done once Ask has gone, as the page is drawn anew by that; at once where there is nothing to wait for. */
export function seeLesson(then?: () => void): void {
  if (isNarrowPage()) go('lesson');
  const wait = () => void (isNarrowPage() && on!.askGoing() ? requestAnimationFrame(wait) : then?.());
  wait();
}

/** Puts the index's drawer out, or takes it back. */
export function drawer(open: boolean): void {
  if (open && root().hasAttribute('data-mf-narrow')) root().dataset.mfDrawer = 'open';
  else delete root().dataset.mfDrawer;
  said();
}

/** What is pressed to bring a tab to the front: the tab, its line in the list of all of them (⌄), and the + that makes one. */
const TABS = '.mg-tab, .mg-tabs-menu li, .mg-tabs-new';

/** Watches the window's width and what is chosen in the tabs' row, keeps Ask seen while it is in front, and keeps the line being typed in
 *  sight while the screen's keyboard takes room under it. */
export function narrowing(page: NarrowOn): void {
  on = page;
  // Heard before anything on the page does something with it.
  let escaped = false;
  for (const kind of ['keydown', 'pointerdown', 'click'])
    window.addEventListener(kind, (event) => void (escaped = event instanceof KeyboardEvent && event.key === 'Escape'), true);
  const showAsk = keepsAskSeen({
    app: page.app,
    inFront: () => isNarrowPage() && page.askOpen(),
    escaped: () => escaped,
    leave: () => {
      // A menu or a picker open in Ask is what Esc closes first (opening.ts has the same).
      if (!document.querySelector('.mg-menu-layer, .mg-popup, .mg-dialog-head')) go('lesson');
    },
  });
  const query = matchMedia(NARROW_QUERY);
  const follow = () => {
    if (query.matches) root().dataset.mfNarrow = '';
    else (delete root().dataset.mfNarrow, drawer(false));
    showAsk();
    mark();
    said();
  };
  query.addEventListener('change', follow);
  follow();
  // Heard after the kit has brought the tab to the front. A tab closed by its × chooses none.
  document.addEventListener('click', (event) => {
    const at = event.target instanceof Element ? event.target : null;
    if (at?.closest(TABS) && !at.closest('.mg-tab-close')) seeLesson();
  });
  // The keyboard shrinks what is seen of the page: the line being typed is brought back into what is left of it.
  window.visualViewport?.addEventListener('resize', () => {
    const typing = document.activeElement;
    if (!root().hasAttribute('data-mf-narrow') || !(typing instanceof HTMLElement) || !typing.closest('.pg-main, .pg-ask')) return;
    requestAnimationFrame(() => typing.scrollIntoView({ block: 'nearest' }));
  });
  // Esc puts the drawer back, as it closes any drawer.
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root().dataset.mfDrawer === 'open' && !event.defaultPrevented) (event.preventDefault(), drawer(false));
  });
}

/** Draws again as the page's narrow state changes. */
function useNarrow(): boolean {
  const [, again] = useState(0);
  useEffect(() => {
    const one = () => again((n) => n + 1);
    heard.add(one);
    return () => void heard.delete(one);
  }, []);
  return root().hasAttribute('data-mf-narrow');
}

/** The top band's button that puts the index out, shown on a narrow screen alone. */
export function IndexButton() {
  const narrow = useNarrow();
  if (!narrow) return null;
  const open = root().dataset.mfDrawer === 'open';
  return (
    <button type="button" class="mg-control mg-button quiet mf-index-button" aria-label={open ? 'Close the index' : 'Open the index'} aria-expanded={open} onClick={() => drawer(!open)}>
      <Glyph name="menu" />
    </button>
  );
}

/** The foot of a narrow page: the lesson, what it comes to, and Ask, one in front; and the shade behind the open drawer. */
export function NarrowBar() {
  const narrow = useNarrow();
  const askOpen = !!on?.askOpen();
  useEffect(mark, [askOpen, narrow]);
  if (!narrow) return null;
  const shown = viewShown(chosen, askOpen);
  const button = (view: View, label: string, glyph: string) => (
    <button type="button" class="mf-foot-button" aria-pressed={shown === view} onClick={() => (drawer(false), go(view))}>
      <Glyph name={glyph} />
      <span>{label}</span>
    </button>
  );
  return (
    <>
      {root().dataset.mfDrawer === 'open' && <button type="button" class="mf-shade" aria-label="Close the index" tabIndex={-1} onClick={() => drawer(false)} />}
      <nav class="mf-foot" aria-label="Views">
        {button('lesson', 'Lesson', 'page')}
        {button('output', 'Output', 'code')}
        {button('ask', 'Ask', 'chat')}
      </nav>
    </>
  );
}
