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
import { NARROW_QUERY, pressed, type View, viewShown } from './narrowed.ts';

export { NARROW, NARROW_QUERY } from './narrowed.ts';

const root = () => document.documentElement;
let chosen: View = 'lesson';
const heard = new Set<() => void>();
const said = () => heard.forEach((one) => one());

function mark(askOpen: boolean): void {
  if (!root().hasAttribute('data-mf-narrow')) return void delete root().dataset.mfView;
  root().dataset.mfView = viewShown(chosen, askOpen);
}

/** Puts the index's drawer out, or takes it back. */
export function drawer(open: boolean): void {
  if (open && root().hasAttribute('data-mf-narrow')) root().dataset.mfDrawer = 'open';
  else delete root().dataset.mfDrawer;
  said();
}

/** Watches the window's width, and keeps the line being typed in sight while the screen's keyboard takes room under it. */
export function narrowing(askOpen: () => boolean): void {
  const query = matchMedia(NARROW_QUERY);
  const follow = () => {
    if (query.matches) root().dataset.mfNarrow = '';
    else (delete root().dataset.mfNarrow, drawer(false));
    mark(askOpen());
    said();
  };
  query.addEventListener('change', follow);
  follow();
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
export function NarrowBar({ askOpen, openAsk, closeAsk }: { askOpen: boolean; openAsk: () => void; closeAsk: () => void }) {
  const narrow = useNarrow();
  useEffect(() => mark(askOpen), [askOpen, narrow]);
  if (!narrow) return null;
  const shown = viewShown(chosen, askOpen);
  const go = (view: View) => {
    const { chosen: next, ask } = pressed(view, askOpen);
    chosen = next;
    drawer(false);
    if (ask === 'open') openAsk();
    if (ask === 'close') closeAsk();
    mark(ask === 'open' ? true : ask === 'close' ? false : askOpen);
    said();
  };
  const button = (view: View, label: string, glyph: string) => (
    <button type="button" class="mf-foot-button" aria-pressed={shown === view} onClick={() => go(view)}>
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
