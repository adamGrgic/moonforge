// One panel in a window of its own, on the desktop or in the browser: the same app with that panel alone, which goes wherever the
// window it was opened from goes. `?see=picture` in the address says which.

import { isDesktop } from '../../moonglass/src/core/desktop.ts';
import { call } from './ask/link.ts';

/** The panel this window is of; null in a whole one. */
export const seeing = (of: readonly { id: string }[], search = location.search): string | null => {
  const said = new URLSearchParams(search).get('see');
  return of.some((one) => one.id === said) ? said : null;
};

/** What is seen rather than read: first where a window is chosen, and edge to edge in one. */
export const GRAPHIC: readonly string[] = ['picture', 'canvas', 'made'];

/** Opens one. In the desktop's window only the app's server can open another or the browser; a browser does both itself. */
export async function openApart(panel: string, way: 'window' | 'browser'): Promise<void> {
  if (isDesktop()) return void (await call('POST', '/see', { panel, in: way }));
  const at = new URL(location.href);
  at.search = `?see=${panel}`;
  at.hash = '';
  // Named, so that one that is open already is brought back and not opened twice.
  if (!open(at, `moonforge-${panel}-${way}`, way === 'window' ? 'popup,width=960,height=760' : '')) throw new Error('The browser did not let it open. Allow pop-ups for this address, and press it again.');
}
