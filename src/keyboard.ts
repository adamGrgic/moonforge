// The keyboard and the lines of the tree: where it goes once what had it is gone, which menu a line has, and where a key acts on the line
// it is pressed on. Nothing is drawn here, and the page is handed in, so that the tests can stand in for it.

import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { typesText } from '../../moonglass/src/core/keyboard.ts';
import { lineOf, ofLine, projectOf } from './dropping.ts';
import { bare } from './notebook.ts';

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
  pressed();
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

/** Every box a file, a lesson or a step of a recipe is written in stands in an element that says whose it is, by the id of the file or the
 *  lesson. */
const WRITES = 'data-writes';
const ownerOf = (at: Element | null | undefined): string | null => at?.closest(`[${WRITES}]`)?.getAttribute(WRITES) ?? null;
/** The file or the lesson somebody writes in, by its id: null where the keyboard is in no box of one. */
export const writtenAt = (at: Element | null): string | null => (at && typesText(at) ? ownerOf(at) : null);

/** A box as it was left: whose it is, what is in it, where the caret or what was chosen is, and the view it was in. */
export interface Left {
  id: string;
  text: string;
  start: number;
  end: number;
  view: string | null;
}
const isBox = (at: Element): at is HTMLTextAreaElement => at.tagName === 'TEXTAREA' && typeof (at as HTMLTextAreaElement).value === 'string';
const leftIn = (at: HTMLTextAreaElement, id: string): Left => ({ id, text: at.value, start: at.selectionStart, end: at.selectionEnd, view: at.closest('[id^="view-"]')?.id?.slice('view-'.length) ?? null });

/** A box that was let go of. What is typed goes on into `left` for as long as `onTyped`, told after each key, is there: `seen` takes that
 *  away once what is added to the page now is drawn. */
export interface Held {
  left: Left;
  onTyped: (() => void) | null;
  seen: () => void;
}

/** Does in a box that was left what a key would have done in it: whether it did anything. Enter is a new line and no more. A letter that is
 *  composed of several keys is not known by its keys, and is not here. */
function typeIn(left: Left, key: string): boolean {
  const { text } = left;
  const put = key === 'Enter' ? '\n' : [...key].length === 1 ? key : '';
  if (!put && key !== 'Backspace' && key !== 'Delete') return false;
  let { start, end } = left;
  // A sign of two halves goes whole.
  if (!put && start === end) {
    if (key === 'Backspace') start -= [...text.slice(Math.max(0, start - 2), start)].at(-1)?.length ?? 0;
    else end += [...text.slice(end, end + 2)][0]?.length ?? 0;
  }
  left.text = text.slice(0, start) + put + text.slice(end);
  left.start = left.end = start + put.length;
  return true;
}

/** What a key pressed is: one that writes, one that is only held with others, or any other, as Tab or one of the app's own. The signs a
 *  keyboard has under AltGr are written, though they come with Ctrl and Alt. */
function kindOf(event: KeyboardEvent): 'typed' | 'held' | 'other' {
  const { key, ctrlKey, altKey, metaKey } = event;
  if (['Shift', 'CapsLock', 'Control', 'Alt', 'AltGraph', 'Meta'].includes(key)) return 'held';
  const isPlain = (!ctrlKey && !altKey && !metaKey) || (event.getModifierState?.('AltGraph') ?? false);
  return isPlain && ([...key].length === 1 || ['Enter', 'Backspace', 'Delete', 'Dead', 'Process', 'Unidentified'].includes(key)) ? 'typed' : 'other';
}

/** What ends each letting go that is still on, and the landing in a box that is. */
const lettings = new Set<() => void>();
let landing: (() => void) | null = null;
/** The person pressed something that puts the keyboard somewhere: nothing takes it away from there any more. */
const pressed = (): void => [...lettings].forEach((end) => end());

export interface Letting {
  page: Pick<Document, 'activeElement' | 'body'>;
  /** What hears the keys, the pointer and where the keyboard goes, before the page does. */
  hears: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;
  frame: (then: () => void) => void;
  now: () => number;
}
/**
 * What has the keyboard is gone, by another window's doing: it is taken out at once, so that no letter goes into what takes its place, and
 * until the person puts it somewhere it is given to nothing, though the page opens what is beside it and would hand it to the first thing
 * there. Whoever types on without looking types into nothing: a key pressed so does nothing either, whether a letter, a space or Enter. That
 * is over a second after their last such key, and at once with any other key, as Tab or one of the app's own, and with the pointer. Where
 * the keyboard is in something that stays, as Ask's box or a question, it is kept there. `gone` says whose boxes are gone, by their ids;
 * null for all of them. Answers the box that was let go of, for whoever keeps what is typed until the person can see that it is gone; null
 * where the keyboard was in no such box.
 */
export function letGo(gone: readonly string[] | null, { page, hears, frame, now }: Letting = { ...here(), hears: window }): Held | null {
  landing?.();
  const at = page.activeElement as HTMLElement | null;
  const owner = ownerOf(at);
  const stays = at && at !== page.body && (owner === null || (gone !== null && !gone.includes(owner))) ? at : null;
  // Out of the box a word half composed is written in it first, and so is kept with the rest.
  if (at && !stays && at !== page.body) at.blur();
  const held: Held | null = at && !stays && owner !== null && isBox(at) ? { left: leftIn(at, owner), onTyped: null, seen: () => frame(() => frame(() => void (held!.onTyped = null))) } : null;
  let until = now() + GOING_MS;
  // While what is typed is kept nobody can see yet why it does not show, however long they stop to think.
  const isOver = () => now() > until && !held?.onTyped;
  const all: readonly [string, (event: Event) => void][] = [
    ['focusin', ({ target }) => {
      if (isOver()) return end();
      if (target === stays) return;
      if (stays?.isConnected) stays.focus();
      if (page.activeElement === target) (target as HTMLElement).blur();
    }],
    ['keydown', (event) => {
      if (isOver()) return end();
      const kind = kindOf(event as KeyboardEvent);
      if (kind === 'held') return;
      if (kind === 'other') return end();
      if (stays) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      until = now() + GOING_MS;
      if (held?.onTyped && typeIn(held.left, (event as KeyboardEvent).key)) held.onTyped();
    }],
    ['pointerdown', () => end()],
  ];
  const end = (): void => (all.forEach(([what, heard]) => hears.removeEventListener(what, heard, true)), void lettings.delete(end));
  lettings.add(end);
  for (const [what, heard] of all) hears.addEventListener(what, heard, true);
  return held;
}

/**
 * The keyboard is given to the box of a file or a lesson, by its id, as soon as that is drawn: with `left` to the one that has what was left
 * in it, with the caret where it was. As a view is opened the kit gives the keyboard to the first thing in it, some frames later: for a
 * second it is taken back from there, and no other file's box has it meanwhile. The person puts it elsewhere at once, by the pointer or by
 * a key that writes nothing. Where there is no such box after that second, any of that file or lesson has it, or what the page has in front.
 */
export function landIn(id: string, left: Left | null, front: () => HTMLElement | null, { page, hears, frame, now }: Landing & Letting = { ...here(), hears: window }): void {
  pressed();
  landing?.();
  const until = now() + GOING_MS;
  let [was, box, isOver] = [left, null as HTMLTextAreaElement | null, false];
  const boxes = () => [...page.querySelectorAll<HTMLTextAreaElement>('textarea')].filter((one) => ownerOf(one) === id);
  /** The very same first: a file may be in a panel and on the page at once, where its box has some empty lines more at its end. */
  const same = () => {
    const all = boxes();
    return was ? [...all.filter((one) => one.value === was!.text), ...all.filter((one) => one.value !== was!.text && bare(one.value) === bare(was!.text))] : all;
  };
  const isTaken = (all: readonly HTMLTextAreaElement[]) =>
    all.some((one) => {
      // Before it has the keyboard, so that the caret is brought into sight as it takes it.
      if (was) one.setSelectionRange(was.start, was.end);
      one.focus();
      if (page.activeElement !== one) return false;
      box = one;
      return true;
    });
  const look = () => {
    if (isOver) return;
    if (box?.isConnected) {
      if (page.activeElement !== box) box.focus();
      // Drawn anew, it is found by what was written in it since.
      was = leftIn(box, id);
    } else isTaken(same());
    if (now() < until) return frame(look);
    if (!box?.isConnected) {
      // Another text has no place of the caret in this one.
      was = null;
      if (!isTaken(boxes()) && (!page.activeElement || page.activeElement === page.body)) front()?.focus();
    }
    end();
  };
  const all: readonly [string, (event: Event) => void][] = [
    ['focusin', ({ target }) => {
      if (box?.isConnected) return void (target !== box && box.focus());
      const owner = ownerOf(target as Element);
      if (owner !== null && owner !== id) (target as HTMLElement).blur();
    }],
    ['keydown', (event) => void (box && kindOf(event as KeyboardEvent) === 'other' && end())],
    ['pointerdown', () => end()],
  ];
  const end = (): void => {
    isOver = true;
    for (const [what, heard] of all) hears.removeEventListener(what, heard, true);
    if (landing === end) landing = null;
  };
  landing = end;
  for (const [what, heard] of all) hears.addEventListener(what, heard, true);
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
/** The search box at the head of a tree. The kit's `focusOutlineSearch` finds one by the tree's label, which both trees of the page have. */
const SEARCH = '.mg-outline input';
/** The line of the tree the keyboard is on, or null where it is anywhere else. */
export const heldLine = (at: Element | null | undefined): string | null => at?.closest(LINES)?.getAttribute('data-line') ?? null;

/** The lines each tree said last that are chosen together in it. The page may draw two trees, and what one says is of that one alone. */
const TOLD = new WeakMap<Element, readonly string[]>();
export const tellChosen = (tree: Element, lines: readonly string[]): void => void TOLD.set(tree, lines);
/** The tree that had the keyboard or was pressed last: a menu, or the list of commands, takes the keyboard from it. */
let used: Element | null = null;
export const usedTree = (tree: Element | null): void => void (used = tree);
/** The lines chosen in the tree that `at` is in, in the order they are drawn, or with none given in the one used last. It is what the tree
 *  shows now: what it said may be of before. A line that is chosen and not drawn, as while something is searched for, is known by what
 *  the tree said alone, as long as that agrees with all it shows. */
export function chosenLines(at?: Element | null): readonly string[] {
  const tree = at?.closest(TREE) ?? (used?.isConnected ? used : null);
  if (!tree) return [];
  const rows = [...tree.querySelectorAll('[data-line]')].map((row) => ({ line: row.getAttribute('data-line')!, on: row.getAttribute('aria-selected') === 'true' }));
  const shown = rows.filter((one) => one.on).map((one) => one.line);
  const told = TOLD.get(tree) ?? [];
  const agrees = shown.every((line) => told.includes(line)) && !rows.some((one) => !one.on && told.includes(one.line));
  return agrees ? told : shown;
}

/** Read before a line is deleted: `gone`, called after, gives the keyboard to the line that took its place, the next one that was not
 *  under it, or the one before it at the end, and where a search found no other, to the search box; `back`, called once it was put back,
 *  gives it to the line itself. Where something else keeps the keyboard, as code that is being written, it stays there. */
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
  /** The search box the keyboard was given here, and the words in it then. */
  let given: { box: HTMLInputElement; words: string } | null = null;
  /** Whether the search box of a tree that has none of these lines took the keyboard: one folded away does not. */
  const toSearch = (all: readonly Element[]) =>
    [...page.querySelectorAll<HTMLElement>(TREE)].some((tree) => {
      const box = all.some((one) => one.closest(TREE) === tree) ? null : tree.querySelector<HTMLInputElement>(SEARCH);
      box?.focus();
      if (!box || page.activeElement !== box) return false;
      // The key that deleted the line may be held still, and is the box's now: after the words it takes none of them.
      box.setSelectionRange(box.value.length, box.value.length);
      given = { box, words: box.value };
      return true;
    });
  const land = (lines: readonly string[], isReady: (there: readonly string[]) => boolean, orSearch = false) => {
    const until = now() + GOING_MS;
    // Free where the person did not put it: nowhere, or in the tree, or where the kit puts it, by a mark, as a view is opened. Where the
    // part that is open is deleted another is opened, and its page is given the keyboard before the tree is drawn again.
    const isFree = () => {
      const at = page.activeElement;
      // In the search box it was put here, for as long as nothing else is typed there.
      if (given && at === given.box) return given.box.value === given.words;
      return !at || at === page.body || at.closest('[data-opened]') !== null || (at.closest(TREE) !== null && !typesText(at));
    };
    const look = () => {
      if (isFree()) {
        const all = rows();
        const there = all.map(idOf);
        const to = isReady(there) ? lines.find((one) => there.includes(one)) : undefined;
        // The tree may be drawn twice, one of them folded away, and a line in that one takes no keyboard.
        for (const one of all.filter((each) => idOf(each) === to)) {
          one.focus();
          if (page.activeElement === one) return;
        }
        if (orSearch && isReady(there) && toSearch(all)) return;
      }
      if (now() < until) frame(look);
    };
    frame(look);
  };
  return { gone: () => land(beside, (there) => !there.includes(line), true), back: () => land([line], () => true) };
}

/** On a line of the tree: a key bound here comes before the same key bound for what is open. F2 and Delete are bound here alone, so that
 *  a stray key anywhere else neither renames nor takes away. */
export const ON_LINE = 'on-a-line';
export function lineContext({ contexts }: Pick<MoonGlass, 'contexts'>): string {
  const plain = () => contexts.get('not-typing');
  contexts.add({ id: ON_LINE, name: 'On a line of Projects', depth: (plain()?.depth ?? 1) + 1, applies: (at, keys) => (plain()?.applies(at, keys) ?? !typesText(at)) && heldLine(at) !== null });
  return ON_LINE;
}

/** Whether the key that is heard now is one still held down. The kit hands a command no key, so this hears each before the kit does. An
 *  event has no phase once it was heard by all, so what a pointer or a menu asks for while a key is held is never taken for its repeat. */
export function repeatsOn(page: Pick<EventTarget, 'addEventListener'>): () => boolean {
  let last: KeyboardEvent | null = null;
  page.addEventListener('keydown', (event) => void (last = event as KeyboardEvent), { capture: true });
  return () => last !== null && last.eventPhase !== 0 && last.repeat;
}
