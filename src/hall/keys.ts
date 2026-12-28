// The keys of a shift (docs/factory.md, part 5): those moonglass's Simulation template has, and here they act only while the hall has the
// keyboard, since a lesson's cells are written with the same keys. The hall hands on what is pressed in it, and nobody else does.

import { nextSpeed } from '../../../moonglass/src/core/transport.ts';
import type { HallPlayer } from './shift.ts';

/** What of a key press is asked: which key, what is held with it, and what in the hall it was pressed in. */
export interface Press {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  defaultPrevented?: boolean;
  isComposing?: boolean;
  /** Whether what has the keyboard matches, as an element says it. */
  target?: { closest?: (selector: string) => unknown } | null;
}

/** What each key does. */
const KEYS: Readonly<Record<string, (player: HallPlayer) => void>> = {
  ' ': (player) => player.play(!player.playing()),
  '.': (player) => player.step(),
  ',': (player) => player.back(),
  Home: (player) => player.restart(),
  End: (player) => (player.play(false), player.seek(player.length)),
  n: (player) => void player.setSeed(player.run.seed + 1),
  '[': (player) => player.setSpeed(nextSpeed(player.speeds, player.speed(), false)),
  ']': (player) => player.setSpeed(nextSpeed(player.speeds, player.speed(), true)),
};
/** The keys as a person is told of them. */
export const KEYS_SAID = 'Space plays and pauses, . and , go a minute on and back, Home and End go to either end, [ and ] change the speed, and n takes another seed.';

/** Where a key is a letter that is written, or chooses among what is there. */
const WRITTEN = 'input, textarea, select, [contenteditable="true"], [role="slider"], [role="listbox"], [role="menu"], [role="tablist"]';
/** What Space presses. */
const PRESSED = 'button, a[href], summary, [role="button"], [role="tab"], [role="switch"]';

/** Does what a key does, and says whether it did anything: a key that is written, pressed or taken by what has the keyboard is let be. Esc
 *  puts away what is said of the box that was pressed: `away` does it, and says whether anything was. */
export function hallKey({ key, target, ...press }: Press, player: HallPlayer, away: () => boolean = () => false): boolean {
  const does = Object.hasOwn(KEYS, key) ? KEYS[key] : undefined;
  if ((!does && key !== 'Escape') || press.ctrlKey || press.metaKey || press.altKey || press.defaultPrevented || press.isComposing) return false;
  if (target?.closest?.(WRITTEN) || (key === ' ' && target?.closest?.(PRESSED))) return false;
  if (!does) return away();
  does(player);
  return true;
}
