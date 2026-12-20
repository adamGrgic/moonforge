// The colours of the app's own languages, laid over code the kit has drawn: the kit colours those it knows and takes no other. Nothing of
// the page is changed: the browser is told which letters are what, and the sheet says in which colour. This goes once the kit takes an
// app's language (moonglass-289), and `colours.ts` is handed to it.

import type { Language } from './colours.ts';
import { languageOf, SORTS, wordsOf } from './colours.ts';

const CODE = '[data-mf-lang] .mg-code-text, .mg-prose-code[data-lang] code';

/** Which language a piece of code is in, by what it stands in. */
const isIn = (code: Element): Language | null => {
  const own = code.closest('[data-mf-lang]')?.getAttribute('data-mf-lang');
  return languageOf(own ?? code.closest('.mg-prose-code')?.getAttribute('data-lang') ?? '');
};

/** Colours what there is, and whatever comes, before it is seen; what is handed back stops it. */
export function paintCode(root: HTMLElement): () => void {
  // A browser that cannot do this shows code as the kit does.
  if (!('highlights' in CSS)) return () => {};
  const sorts = new Map(SORTS.map((one) => [one, new Highlight()] as const));
  for (const [name, one] of sorts) CSS.highlights.set(`mf-${name}`, one);
  const lay = (code: Element, language: Language) => {
    const texts: Text[] = [];
    const walk = document.createTreeWalker(code, NodeFilter.SHOW_TEXT);
    // Words over several lines that the kit knows for such are left to it.
    while (walk.nextNode()) texts.push(walk.currentNode as Text);
    const all = texts.map((one) => one.data).join('');
    let begins = 0;
    for (const line of all.split('\n')) {
      for (const { from, to, sort } of wordsOf(language, line)) {
        let at = 0;
        for (const text of texts) {
          const [a, b] = [Math.max(begins + from, at), Math.min(begins + to, at + text.length)];
          if (a < b && !(language === 'shader' && sort !== 'comment' && text.parentElement?.closest('.mg-tok-comment'))) sorts.get(sort)!.add(new StaticRange({ startContainer: text, startOffset: a - at, endContainer: text, endOffset: b - at }));
          at += text.length;
          if (at >= begins + to) break;
        }
      }
      begins += line.length + 1;
    }
  };
  const paint = () => {
    for (const one of sorts.values()) one.clear();
    for (const code of root.querySelectorAll(CODE)) {
      const language = isIn(code);
      if (language) lay(code, language);
    }
  };
  // Only what changes code is a reason: the rest of the app changes many times a second while something plays.
  const ours = (node: Node) => (node instanceof Element ? node : node.parentElement)?.closest('.mg-code, .mg-prose-code') != null;
  const holds = (node: Node) => node instanceof Element && (ours(node) || node.querySelector(CODE) !== null);
  const watch = new MutationObserver((all) => {
    if (all.some((one) => ours(one.target) || [...one.addedNodes, ...one.removedNodes].some(holds))) paint();
  });
  watch.observe(root, { childList: true, characterData: true, subtree: true });
  paint();
  return () => {
    watch.disconnect();
    for (const name of sorts.keys()) CSS.highlights.delete(`mf-${name}`);
  };
}
