// What a word of code means, beside it: as the pointer rests on it, or by a key for the one the caret is in. The card takes no keyboard and
// no press, and goes as soon as anything else is done. It goes to the kit's editor with the colours (moonglass-289); `meanings.ts` stays.

import type { About, Meaning } from './meanings.ts';
import { meaningOf } from './meanings.ts';
import type { Laid } from './painted.ts';
import { laidIn } from './painted.ts';

/** How long a word is rested on before it is explained; with one shown, the next is at once. */
const RESTS = 350;
const ROOM = 6;

export interface Explained {
  /** Explains the word the caret is in; whether there was something to say. */
  atCaret(): boolean;
  /** Says it again, as it is now. */
  again(): void;
}

/** `about` says what is known of the program a piece of code is of. */
export function explainCode(about: (code: Element, text: string) => About): Explained {
  const card = document.createElement('div');
  card.className = 'mg-tip mf-meaning';
  card.hidden = true;
  card.id = 'mf-meaning';
  document.body.append(card);
  let shown: { code: Element; laid: Laid } | null = null;
  let due: ReturnType<typeof setTimeout> | undefined;
  let waits: string | null = null;

  const rangeOf = ({ pieces }: Laid): Range => {
    const range = document.createRange();
    const last = pieces.at(-1)!;
    range.setStart(pieces[0]!.text, pieces[0]!.from);
    range.setEnd(last.text, last.to);
    return range;
  };
  /** All of the text a piece of code is of: the editor draws only the lines in sight, and holds the rest. */
  const whole = (code: Element): string => code.closest('.mg-code')?.querySelector('textarea')?.value ?? code.textContent ?? '';
  const meaning = (code: Element, laid: Laid): Meaning | null => {
    const language = laidIn(code)?.language;
    return language ? meaningOf(language, laid.line, laid.word, about(code, whole(code))) : null;
  };
  const hide = () => {
    clearTimeout(due);
    waits = null;
    shown = null;
    card.hidden = true;
  };
  const fill = (said: Meaning, sort: string) => {
    const part = (name: string, text: string) => Object.assign(document.createElement('span'), { className: `mf-meaning-${name}`, textContent: text });
    const title = part('title', said.title);
    title.dataset.sort = sort;
    card.replaceChildren(title, part('says', said.says), ...(said.here ? [part('here', said.here)] : []), ...(said.now ? [part('now', `Now ${said.now}`)] : []));
  };
  const show = (code: Element, laid: Laid, asked = false): boolean => {
    const said = meaning(code, laid);
    if (!said) return hide(), false;
    shown = { code, laid };
    waits = null;
    fill(said, laid.word.sort);
    // Asked for by a key it is read out; rested on, it is only seen.
    card.setAttribute('role', asked ? 'status' : 'tooltip');
    card.hidden = false;
    const at = rangeOf(laid).getBoundingClientRect();
    const { width, height } = card.getBoundingClientRect();
    const under = at.bottom + ROOM;
    const top = under + height <= innerHeight - ROOM ? under : at.top - ROOM - height;
    card.style.transform = `translate(${Math.round(Math.max(ROOM, Math.min(at.left, innerWidth - width - ROOM)))}px, ${Math.round(Math.max(ROOM, top))}px)`;
    return true;
  };

  /** The word of code under a place in the window: what is typed in lies over the words, so they are found by where they are drawn. */
  const under = (target: Element, x: number, y: number): { code: Element; laid: Laid } | null => {
    const block = target.closest('[data-mf-lang], .mg-prose-code[data-lang]');
    if (!block || !target.closest('.mg-code-box, .mg-prose-code pre')) return null;
    for (const code of block.matches('.mg-prose-code') ? block.querySelectorAll('code') : block.querySelectorAll('.mg-code-text')) {
      const { top, bottom } = code.getBoundingClientRect();
      if (y < top || y > bottom) continue;
      for (const laid of laidIn(code)?.words ?? []) {
        const at = rangeOf(laid).getBoundingClientRect();
        if (x >= at.left && x <= at.right && y >= at.top - 2 && y <= at.bottom + 2) return { code, laid };
      }
    }
    return null;
  };
  const same = (a: { code: Element; laid: Laid } | null, b: { code: Element; laid: Laid }) => a !== null && a.code === b.code && a.laid.nth === b.laid.nth && a.laid.word.from === b.laid.word.from;

  let asked = 0;
  document.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return;
    const { target, clientX: x, clientY: y, buttons } = event;
    // Over anything but code this is all that is done.
    if (buttons || !(target instanceof Element) || !target.closest('.mg-code, .mg-prose-code')) return void ((shown || waits) && hide());
    cancelAnimationFrame(asked);
    asked = requestAnimationFrame(() => {
      const found = under(target, x, y);
      if (!found) return hide();
      if (same(shown, found)) return;
      const key = `${found.laid.nth}:${found.laid.word.from}:${found.laid.line}`;
      if (shown) return void show(found.code, found.laid);
      if (waits === key) return;
      clearTimeout(due);
      waits = key;
      due = setTimeout(() => found.code.isConnected && show(found.code, found.laid), RESTS);
    });
  }, { passive: true });
  const away = () => {
    cancelAnimationFrame(asked);
    if (shown || waits) hide();
  };
  for (const kind of ['pointerdown', 'wheel', 'scroll', 'input', 'blur'] as const) addEventListener(kind, away, { capture: true, passive: true });
  document.documentElement.addEventListener('pointerleave', away);
  addEventListener('keydown', (event) => {
    if (!card.hidden && event.key === 'Escape') event.stopPropagation();
    // The keys held for others say nothing by themselves.
    if (!['Alt', 'Control', 'Shift', 'Meta'].includes(event.key)) away();
  }, { capture: true });

  return {
    atCaret() {
      const box = document.activeElement;
      if (!(box instanceof HTMLTextAreaElement) || !box.closest('[data-mf-lang]')) return false;
      const before = box.value.slice(0, box.selectionStart).split('\n');
      const at = before.at(-1)!.length;
      const row = [...box.closest('.mg-code')!.querySelectorAll('.mg-code-line')].find((one) => one.querySelector('.mg-code-num')?.textContent?.trim() === String(before.length));
      const code = row?.querySelector('.mg-code-text');
      const all = (code && laidIn(code)?.words) ?? [];
      // Between two words, the one that begins here.
      const laid = all.find(({ word }) => at >= word.from && at < word.to) ?? all.find(({ word }) => at === word.to);
      return code && laid ? show(code, laid, true) : false;
    },
    again() {
      if (!shown) return;
      if (!shown.code.isConnected) return hide();
      const said = meaning(shown.code, shown.laid);
      if (said) fill(said, shown.laid.word.sort);
    },
  };
}
