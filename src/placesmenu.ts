// Where the menu of the workspaces opens by its key, and where the keyboard goes back to after it: apart from what is drawn, so that a
// test holds it with no browser. The button of the menu is drawn twice, in the bar where the app's name would stand and in the page's top
// row, and the look hides one of the two; a panel in a window of its own has neither.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';

/** How wide a menu is taken to be, so that one opened near the window's right edge is all in it. */
const WIDE = 240;
const EDGE = 8;

/** Opens the menu under the one of its buttons that is seen, or at the window's top left where none is, with the keyboard in it. `held` is
 *  what has the keyboard now, and has it again once the menu is closed. */
export function openPlaces(menus: MoonGlass['menus'], buttons: Iterable<HTMLElement>, held: HTMLElement | null, width: number): void {
  // Pressed again with the menu open, it is the same menu.
  if (menus.open?.id === 'places') return;
  const seen = [...buttons].find((one) => one.checkVisibility()) ?? null;
  const under = seen?.getBoundingClientRect();
  const at = under ? { x: Math.max(EDGE, Math.min(under.left, width - WIDE - EDGE)), y: under.bottom + 2 } : { x: EDGE, y: EDGE };
  // Over another menu, the keyboard is in that one, which goes: what that was opened from has it back.
  const from = menus.open?.from ?? held ?? seen;
  menus.show('places', at, null, true, from ? { from } : {});
}
