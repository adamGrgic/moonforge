// Where the menu of the workspaces opens by its key, where the keyboard goes back to after it, and what it says is in each: apart from
// what is drawn, so that a test holds it with no browser. The button of the menu is drawn twice, in the bar where the app's name would
// stand and in the page's top row, and the look hides one of the two; a panel in a window of its own has neither.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { titleOf } from './names.ts';

/** The widest the kit draws a menu, so that one opened near the window's right edge is all in it. */
const WIDE = 360;
const EDGE = 8;
/** About how many letters of a menu's quiet line fit at that width, before the kit cuts it with three dots. */
const ROOM = 44;

/** The quiet line under a workspace's name: its projects' names in their order, and where they do not all fit, the first few and how many
 *  more. A project called as the workspace is not said again, and with nothing left to say there is no line. */
export function hintOf({ name, projects }: { name: string; projects: readonly { name: string }[] }): { hint?: string } {
  const names = projects.map((one) => titleOf(one.name)).filter((one) => one.toLowerCase() !== titleOf(name).toLowerCase());
  if (!names.length) return {};
  const all = names.join(', ');
  if (names.length === 1 || all.length <= ROOM) return { hint: all };
  for (let count = names.length - 1; count > 0; count--) {
    const line = `${names.slice(0, count).join(', ')} and ${names.length - count} more`;
    if (line.length <= ROOM) return { hint: line };
  }
  // The kit cuts the end of a line, so before a name this long the count comes first: of all the workspace holds.
  return { hint: `${projects.length} projects: ${names[0]}` };
}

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
