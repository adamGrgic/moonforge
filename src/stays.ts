// The lesson stays where it is read as Ask comes and goes in a small window. There its width changes more than once on the way (under.ts),
// and the same number of pixels is then another place in the text. So what is kept is the paragraph at the top, and how far into it.
// Where the lesson and what it comes to are side by side all along, nothing here moves anything: opening.ts keeps the scroll as it did.

type Box = Pick<HTMLElement, 'getBoundingClientRect'>;
type Scroller = Pick<HTMLElement, 'getBoundingClientRect' | 'querySelectorAll' | 'scrollTop' | 'scrollTo'>;

/** A cell of the lesson, a block in it by its number, or the cell itself (null), and how far into that the top is: a share of its height,
 *  which stays true as it wraps anew, and the pixels past its foot, or over its head. */
export interface Place {
  cell: number;
  block: number | null;
  share: number;
  px: number;
}

const CELLS = '.nb-head, .nb-piece';
/** What a cell is made of. The lines of a block of code are drawn only while they are in sight, so it counts as one. */
const BLOCKS = ':is(h1, h2, h3, h4, h5, h6, p, li, pre, tr, figure, img, canvas, .mg-code):not(.mg-code *)';
const boxesIn = (one: Pick<HTMLElement, 'querySelectorAll'>, which: string): HTMLElement[] => [...one.querySelectorAll<HTMLElement>(which)];

/** What is at the top of a lesson as it is scrolled now; null where nothing is drawn in it. */
export function placeIn(lesson: Scroller): Place | null {
  const top = lesson.getBoundingClientRect().top;
  const reached = (one: Box) => one.getBoundingClientRect().top <= top + 0.5;
  const cells = boxesIn(lesson, CELLS);
  if (!cells.length) return null;
  const cell = Math.max(0, cells.findLastIndex(reached));
  const blocks = boxesIn(cells[cell]!, BLOCKS);
  // The last to begin over the top is the innermost, as a paragraph in a line of a list.
  const block = blocks.findLastIndex(reached);
  if (block < 0) return { cell, block: null, share: 0, px: top - cells[cell]!.getBoundingClientRect().top };
  const at = blocks[block]!.getBoundingClientRect();
  const into = Math.max(0, top - at.top);
  return into < at.height ? { cell, block, share: into / at.height, px: 0 } : { cell, block, share: 1, px: into - at.height };
}

/** Scrolls a lesson so that a place in it is at the top, as nearly as it scrolls. */
export function putAt(lesson: Scroller, { cell, block, share, px }: Place): void {
  const its = boxesIn(lesson, CELLS)[cell];
  const one = its && (block === null ? its : boxesIn(its, BLOCKS)[block]);
  if (!one) return;
  const at = one.getBoundingClientRect();
  const off = at.top + share * at.height + px - lesson.getBoundingClientRect().top;
  if (Math.abs(off) >= 0.5) lesson.scrollTo({ top: lesson.scrollTop + off, behavior: 'instant' });
}

/** How long after Ask is opened or closed its place is seen to: longer than its slide, and than the page takes to settle after it. */
const LASTS = 1000;

export interface StaysOn {
  /** The scroller of the lesson in front, where it is drawn. */
  lesson: () => HTMLElement | null;
  /** Which lesson that is: another one's place is not its own. */
  which: () => string | null;
}

export interface Stays {
  /** Called before Ask opens, and before it closes: keeps what is at the top now, and sees to it until the page has settled. What was kept
   *  the last time is kept on where nobody scrolled since, so that opening and closing by turns does not creep. */
  keep(): void;
  /** Puts it back at once; whether it did. It does not where what the lesson comes to was at no moment under it. */
  put(): boolean;
}

export function lessonStays({ lesson, which }: StaysOn): Stays {
  let kept: { which: string | null; place: Place; scroll: number } | null = null;
  /** While it is seen to; and whether the output was under the lesson at any moment of that. */
  let [on, wasUnder] = [false, false];
  let ends: ReturnType<typeof setTimeout> | undefined;
  let watched: HTMLElement | null = null;
  let sizes: ResizeObserver | null = null;
  const isUnder = (one: HTMLElement) => !document.documentElement.hasAttribute('data-mf-narrow') && !!one.closest('.pg-page')?.hasAttribute('data-under');

  const put = (): boolean => {
    const one = lesson();
    if (!on || !kept || kept.which !== which() || !one?.clientHeight) return false;
    wasUnder ||= isUnder(one);
    if (!wasUnder) return false;
    putAt(one, kept.place);
    kept.scroll = one.scrollTop;
    return true;
  };
  // The dock draws the page anew as Ask comes and goes, so each frame it is asked which one it is. Its sizes are told before anything is
  // painted, so that the lesson is at no moment seen elsewhere.
  const watch = () => {
    if (!on) return;
    const one = lesson();
    if (one && one !== watched) {
      sizes ??= new ResizeObserver(() => void put());
      sizes.disconnect();
      sizes.observe((watched = one));
      const words = one.querySelector('.nb-page');
      if (words) sizes.observe(words);
    }
    requestAnimationFrame(watch);
  };
  const end = () => {
    on = false;
    watched = null;
    sizes?.disconnect();
    if (!wasUnder) kept = null;
  };
  // Whoever goes elsewhere in it meanwhile is not taken back. What is pressed or typed in Ask, and its button, move nothing in the lesson.
  for (const kind of ['wheel', 'touchmove', 'pointerdown', 'keydown'])
    document.addEventListener(kind, (event) => {
      if (on && !(event.target as Element | null)?.closest?.('.mg-group[data-group="ask"], .ask-button')) kept = null;
    }, { capture: true, passive: true });

  return {
    keep() {
      const one = lesson();
      if (!one) return;
      if (kept && (kept.which !== which() || (!on && Math.abs(one.scrollTop - kept.scroll) > 1))) kept = null;
      if (!kept) {
        const place = placeIn(one);
        kept = place && { which: which(), place, scroll: one.scrollTop };
      }
      wasUnder = (on && wasUnder) || isUnder(one);
      clearTimeout(ends);
      ends = setTimeout(end, LASTS);
      if (on) return;
      on = true;
      watch();
    },
    put,
  };
}
