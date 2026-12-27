// The keyboard and the lines of the tree: where it goes once what had it is gone, and which lines F2 and Delete mean something on. Nothing
// is drawn here, and the page is handed in, so that the tests can stand in for it.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { typesText } from '../../moonglass/src/core/keyboard.ts';
import { lineOf } from './dropping.ts';
import { isNewLine } from './newlessons.ts';

/** How long what was pressed may take to go: a notice and a list leave softly, and the keyboard is nowhere only once they are gone. */
const GOING_MS = 1000;

export interface Landing {
  page: Pick<Document, 'activeElement' | 'body' | 'querySelector'>;
  frame: (then: () => void) => void;
  now: () => number;
}
const here = (): Landing => ({ page: document, frame: (then) => void requestAnimationFrame(then), now: () => performance.now() });

/** The keyboard is given to the line of a part in the tree, or where that is not drawn to what the page has in front, as soon as nothing
 *  has it. Where something keeps it, as code that was being written, it stays there. */
export function landOn(part: string, front: () => HTMLElement | null, { page, frame, now }: Landing = here()): void {
  const until = now() + GOING_MS;
  const isNowhere = () => !page.activeElement || page.activeElement === page.body;
  const look = () => {
    if (isNowhere()) {
      page.querySelector<HTMLElement>(`.mf-projects [data-line="${CSS.escape(lineOf(part))}"]`)?.focus();
      // A line in a panel that is folded away takes no keyboard.
      if (isNowhere()) front()?.focus();
      if (!isNowhere()) return;
    }
    if (now() < until) frame(look);
  };
  frame(look);
}

/** Where F2 and Delete act: wherever nothing is typed, but for a line that offers new lessons, which has no name and is nothing to delete. */
export const NAMED = 'not-typing-and-named';
export function namedContext({ contexts }: Pick<MoonGlass, 'contexts'>): string {
  const plain = () => contexts.get('not-typing');
  contexts.add({
    id: NAMED,
    name: 'While nothing is typed, and not on new lessons that are offered',
    depth: plain()?.depth ?? 1,
    applies: (at, event) => (plain()?.applies(at, event) ?? !typesText(at)) && !isNewLine(at?.closest('[data-line]')?.getAttribute('data-line') ?? null),
  });
  return NAMED;
}
