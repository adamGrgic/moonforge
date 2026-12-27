// The keyboard and the lines of the tree: where it goes once what had it is gone, which menu a line has, and where a key acts on the line
// it is pressed on and where on what is open. Nothing is drawn here, and the page is handed in, so that the tests can stand in for it.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { typesText } from '../../moonglass/src/core/keyboard.ts';
import { lineOf, ofLine, projectOf } from './dropping.ts';

/** How long what was pressed may take to go: a notice and a list leave softly, and the keyboard is nowhere only once they are gone. */
const GOING_MS = 1000;

export interface Landing {
  page: Pick<Document, 'activeElement' | 'body' | 'querySelector' | 'querySelectorAll'>;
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

/** The menu a line of the tree has, by the line alone: the tree opens it, and the keys do what stands in it. A section of a lesson, an
 *  output of a file, the line of lessons kept from before and the one that offers new lessons have none. */
export type LineMenu = 'project' | 'part' | 'component';
export function menuOf(line: string | null): LineMenu | null {
  if (projectOf(line) !== null) return 'project';
  if (!line || !/^[pc]:/.test(line)) return null;
  const { component, output } = ofLine(line);
  return component === null ? 'part' : output ? null : 'component';
}

const TREE = '.mf-projects';
const LINES = `${TREE} [data-line]`;
/** The line of the tree the keyboard is on, or null where it is anywhere else. */
export const heldLine = (at: Element | null | undefined): string | null => at?.closest(LINES)?.getAttribute('data-line') ?? null;

/** How many deletions, or Undos of one, have yet to give the keyboard to a line. */
let landing = 0;
/** Whether the person put the keyboard nowhere: it is on the page itself, or where the kit puts it, by a mark, as a view is opened. A part
 *  that is open is deleted, another is opened, and the kit gives the keyboard to that one's page before the tree is drawn again. */
const isNobodys = (at: Element | null | undefined, body: Element | null = null): boolean => !at || at === body || at.tagName === 'BODY' || at.closest('[data-opened]') !== null;

/** Read before a line is deleted: `gone`, called after, gives the keyboard to the line that took its place, the next one that was not
 *  under it, or the one before it at the end; `back`, called once it was put back, gives it to the line itself. Where something else
 *  keeps the keyboard, as code that is being written, it stays there. */
export function leaving(line: string, { page, frame, now }: Landing = here()): { gone: () => void; back: () => void } {
  const idOf = (row: Element) => row.getAttribute('data-line')!;
  const rows = () => [...page.querySelectorAll<HTMLElement>(LINES)];
  const drawn = rows();
  const held = page.activeElement?.closest(LINES);
  const row = drawn.find((one) => one === held && idOf(one) === line) ?? drawn.find((one) => idOf(one) === line);
  const beside: string[] = [];
  if (row) {
    const tree = drawn.filter((one) => one.closest(TREE) === row.closest(TREE));
    const deep = (one: Element) => Number(one.getAttribute('aria-level'));
    const at = tree.indexOf(row);
    let next = at + 1;
    while (tree[next] && deep(tree[next]!) > deep(row)) next++;
    beside.push(...[...tree.slice(next), ...tree.slice(0, at).reverse()].map(idOf));
  }
  const land = (lines: readonly string[], isReady: (there: readonly string[]) => boolean) => {
    const until = now() + GOING_MS;
    landing++;
    const isFree = () => {
      const at = page.activeElement;
      return isNobodys(at, page.body) || (at!.closest(TREE) !== null && !typesText(at));
    };
    const look = () => {
      if (isFree()) {
        const all = rows();
        const there = all.map(idOf);
        const to = isReady(there) ? lines.find((one) => there.includes(one)) : undefined;
        // The tree may be drawn twice, one of them folded away, and a line in that one takes no keyboard.
        for (const one of all.filter((each) => idOf(each) === to)) {
          one.focus();
          if (page.activeElement === one) return void landing--;
        }
      }
      if (now() < until) frame(look);
      else landing--;
    };
    frame(look);
  };
  return { gone: () => land(beside, (there) => !there.includes(line)), back: () => land([line], () => true) };
}

/** Where F2 and Delete act on what is open: wherever nothing is typed, but for a line of the tree, where they act on that line alone
 *  (`ON_LINE`). Nor do they while the keyboard is on its way to a line, so that Delete pressed twice in a row never takes what is open. */
export const NAMED = 'not-typing-and-no-line';
/** On a line of the tree: a key bound here comes before the same key bound for what is open. */
export const ON_LINE = 'on-a-line';
export function lineContexts({ contexts }: Pick<MoonGlass, 'contexts'>): { named: string; onLine: string } {
  const plain = () => contexts.get('not-typing');
  const isPlain = (at: Element | null, keys?: string) => plain()?.applies(at, keys) ?? !typesText(at);
  const depth = plain()?.depth ?? 1;
  contexts.add({ id: NAMED, name: 'While nothing is typed, and not on a line of Projects', depth, applies: (at, keys) => isPlain(at, keys) && heldLine(at) === null && !(landing > 0 && isNobodys(at)) });
  contexts.add({ id: ON_LINE, name: 'On a line of Projects', depth: depth + 1, applies: (at, keys) => isPlain(at, keys) && heldLine(at) !== null });
  return { named: NAMED, onLine: ON_LINE };
}
