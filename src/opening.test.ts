// Ask opened and closed over a lesson that was scrolled: which paragraph is at the top, before, while and after. opening.ts and under.ts are
// the real ones, with a real dock. In the place of a browser stands a page of paragraphs that wrap at the width app.css gives the lesson,
// drawn frame by frame: what waits for a frame, then the layout, then what watches for a size. How it looks is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import type { Dock } from '../../moonglass/src/core/dock.ts';
import { close as closeIn, groupOf } from '../../moonglass/src/core/dock.ts';
import { pageDock } from './page.ts';
import { byItsRoom, fitsBeside, LESSON_LEAST } from './under.ts';

const state = globalThis as unknown as { calmHere: boolean };
registerHooks({
  load: (url, context, next) =>
    /moonglass\/src\/preact\/index\.ts$/.test(url) ? { format: 'module', source: "export const motionNow = () => ({ calm: globalThis.calmHere, tier: 'full' });", shortCircuit: true } : next(url, context),
});
const { pageOpening } = await import('./opening.ts');

const [INDEX, ASK, TALL, PAD] = [300, 380, 640, 24];
/** How far the kit lays Ask's part over the page beside it, which has that much more room for as long as Ask's column is there, also while that
 *  is nothing wide: `min(clamp(0px, 1px - var(--mg-dock-edge), 1px), var(--mg-dock-rim))`, by what app.css gives the two, unless app.css
 *  takes it away. */
const OVER = (() => {
  const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const said = (what: RegExp) => Number(what.exec(css)?.[1]);
  const [edge, rim] = [said(/\[data-page\] \.tpl \{[^}]*--mg-dock-edge: (\d+)px;/), said(/--mg-dock-rim: (\d+)px;/)];
  assert.deepEqual([edge, rim], [0, 1], 'as the page has them: else what is modelled here is to be looked at again');
  const away = /\[data-page\] \.mg-part:has\(> \.mg-group\[data-group='ask'\]\) \{[^}]*margin-left: 0;/.test(css);
  return away ? 0 : Math.min(Math.max(0, 1 - edge), rim);
})();
/** The lesson: each cell its paragraphs, by how many letters each has, or a block of code, by its height. */
const LESSON: readonly (readonly { letters?: number; high?: number }[])[] = [
  [{ letters: 24 }, { letters: 210 }, { letters: 340 }, { letters: 95 }],
  [{ high: 330 }, { letters: 60 }],
  [{ letters: 20 }, { letters: 180 }, { letters: 420 }],
  [{ high: 210 }],
  [{ letters: 30 }, { letters: 260 }, { letters: 150 }, { letters: 310 }, { letters: 120 }],
];

/** Who watches a size: under.ts has one watcher for every page there is, so they are for all of the tests. */
type Told = (all: { target: object; contentRect: { height: number; width: number } }[]) => void;
const watching = new Set<{ all: Map<object, string>; tell: Told }>();
class Observer {
  private readonly own: { all: Map<object, string>; tell: Told };
  constructor(tell: Told) {
    this.own = { all: new Map(), tell };
    watching.add(this.own);
  }
  observe(one: object) {
    if (!this.own.all.has(one)) this.own.all.set(one, '');
  }
  unobserve(one: object) {
    this.own.all.delete(one);
  }
  disconnect() {
    this.own.all.clear();
  }
}

interface World {
  wide: number;
  index?: boolean;
  calm?: boolean;
  /** Whether the browser moves the scroll itself, so that what is at the top stays as words over it wrap anew. Not every one does. */
  anchors?: boolean;
}

function page({ wide, index = true, calm = false, anchors = false }: World) {
  state.calmHere = calm;
  let [now, ask, drawnAt] = [0, 0, 0];
  let slide: { from: number; begun: number; done: () => void } | null = null;
  const narrow = wide <= 760;
  const room = () => (narrow ? wide : Math.max(220, wide - (index ? INDEX : 0) - ask + (groupOf(dock.root, 'ask') ? OVER : 0)));

  // The time, by hand: a frame is 16 ms.
  let [frames, timers, nth]: [(() => void)[], Map<number, { at: number; run: () => void }>, number] = [[], new Map(), 0];

  /** The page of the lesson, drawn anew each time the dock is. */
  function draws() {
    const [marks, style] = [new Set<string>(), new Map<string, string>()];
    let [top, connected] = [0, true];
    const isUnder = () => marks.has('data-under') && !narrow;
    const width = () => (isUnder() ? Math.min(room(), parseFloat(style.get('--mf-lesson-most') ?? 'Infinity')) : narrow ? wide : Math.max(Math.min(LESSON_LEAST, room()), room() - 380));
    const high = ({ letters, high: fixed }: (typeof LESSON)[number][number], w: number) => fixed ?? Math.ceil((letters! * 7.5) / (w - 2 * PAD)) * 22;
    /** Every cell and what is in it, each from its top to its foot, from the top of the lesson. */
    const laid = () => {
      let y = 10;
      const w = width();
      const cells = LESSON.map((cell) => {
        const from = y;
        const parts = cell.map((one) => {
          const at = { from: y, to: y + high(one, w) };
          y = at.to + 12;
          return at;
        });
        y += 16;
        return { from, to: y, parts };
      });
      return { cells, end: y + 60 };
    };
    const seen = () => (isUnder() ? TALL * 0.6 : TALL);
    const most = () => Math.max(0, laid().end - seen());
    const box = (at: () => { from: number; to: number }, more: object = {}) => ({ ...more, getBoundingClientRect: () => ({ top: 40 + at().from - top, bottom: 40 + at().to - top, height: at().to - at().from }) });
    const cells = LESSON.map((cell, c) => box(() => laid().cells[c]!, { querySelectorAll: () => cell.map((_, p) => box(() => laid().cells[c]!.parts[p]!)) }));
    const root = {
      get isConnected() { return connected; },
      hasAttribute: (name: string) => marks.has(name),
      toggleAttribute: (name: string, on: boolean) => (on ? marks.add(name) : marks.delete(name), on),
      style: { setProperty: (name: string, to: string) => void style.set(name, to), removeProperty: (name: string) => void style.delete(name) },
      size: () => ({ width: room(), height: TALL }),
    };
    const sheet = { get isConnected() { return connected; }, size: () => ({ width: width(), height: laid().end }) };
    const nb = {
      get isConnected() { return connected; },
      get scrollTop() { return lays(), top; },
      set scrollTop(to: number) { (lays(), (top = Math.round(Math.min(most(), Math.max(0, to)))), (was = first())); },
      get clientHeight() { return seen(); },
      getBoundingClientRect: () => (lays(), { top: 40, bottom: 40 + seen(), height: seen() }),
      querySelectorAll: () => cells,
      querySelector: () => sheet,
      closest: (which: string) => (which === '.pg-page' ? root : null),
      scrollTo({ top: to }: { top: number }) { this.scrollTop = to; },
      size: () => ({ width: width(), height: seen() }),
    };
    /** What is at the top: the paragraph, and how far into it. */
    const first = () => {
      const all = laid().cells.flatMap((one) => one.parts);
      const at = all.findIndex((one) => one.to > top);
      const one = all[at]!;
      return { paragraph: at, share: Math.max(0, (top - one.from) / (one.to - one.from)), px: top - one.from, w: width() };
    };
    let was = first();
    /** The browser's own layout: what is scrolled stays in the lesson, and at what was at the top where it sees to that. */
    const lays = () => {
      if (anchors && was.w !== width()) top = Math.round(laid().cells.flatMap((one) => one.parts)[was.paragraph]!.from + was.px);
      top = Math.max(0, Math.min(most(), top));
      if (was.w !== width()) was = first();
    };
    return { root, nb, sheet, lays, first: () => (lays(), first()), under: isUnder, most, gone: () => (connected = false) };
  }

  let dock: Dock = pageDock();
  let front = draws();
  const app = {
    get dock() { return dock; },
    setDock(next: Dock | ((was: Dock) => Dock)) {
      const had = !!groupOf(dock.root, 'ask');
      dock = typeof next === 'function' ? next(dock) : next;
      const has = !!groupOf(dock.root, 'ask');
      if (had === has) return;
      // The page is put in a split of the dock, or taken out of one, and drawn anew there.
      front.gone();
      front = draws();
      byItsRoom(front.root as unknown as HTMLElement);
      slide = null;
      // The first frame of a slide is drawn where the slide begins, with the page as wide as it was.
      [ask, drawnAt] = [has && calm ? ASK : 0, now + 16];
    },
    openView: (_id: string) => {},
    closeTab: (id: string) => (app.setDock((was) => closeIn(was, id)), true),
    toggleView: () => {},
    run: () => app.openView('ask'),
  };
  const heard: Record<string, ((event: object) => void)[]> = {};
  const part = {
    getBoundingClientRect: () => ({ width: ask }),
    animate: () => {
      let [done, stopped]: [() => void, () => void] = [() => {}, () => {}];
      const finished = new Promise<void>((yes, no) => ([done, stopped] = [yes, no]));
      slide = { from: ask, begun: now, done };
      return { finished, cancel: () => ((slide = null), (ask = ASK), stopped()) };
    },
  };
  Object.assign(globalThis, {
    document: {
      body: {},
      activeElement: null,
      documentElement: { hasAttribute: (name: string) => name === 'data-mf-narrow' && narrow },
      getAnimations: () => [],
      querySelector: (which: string) => (which.startsWith('.mg-group') && groupOf(dock.root, 'ask') ? { parentElement: part } : null),
      addEventListener: (kind: string, tell: (event: object) => void) => void (heard[kind] ??= []).push(tell),
    },
    CSSAnimation: class {},
    HTMLElement: class {},
    getComputedStyle: () => ({ getPropertyValue: (name: string) => (name === '--mg-motion-leave' ? '180ms' : '') }),
    ResizeObserver: Observer,
    requestAnimationFrame: (run: () => void) => frames.push(run),
    setTimeout: (run: () => void, ms = 0) => (timers.set((nth += 1), { at: now + ms, run }), nth),
    clearTimeout: (which: number) => void timers.delete(which),
  });
  byItsRoom(front.root as unknown as HTMLElement);

  /** Once round: what is due, what waits for the frame, the layout, and then who watches a size, the outer first. */
  const frame = async () => {
    now += 16;
    for (const [id, { at, run }] of [...timers]) if (at <= now) (timers.delete(id), run());
    if (slide) {
      const gone = Math.min(1, (now - slide.begun) / 180);
      ask = slide.from * (1 - gone ** 2);
      if (gone === 1) (slide.done(), (slide = null));
    } else if (groupOf(dock.root, 'ask')) ask = calm ? ASK : ASK * (1 - (1 - Math.min(1, (now - drawnAt) / 260)) ** 2);
    await new Promise<void>((done) => setImmediate(done));
    const due = frames;
    frames = [];
    for (const one of due) one();
    for (const depth of ['root', 'nb', 'sheet'] as const) {
      front.lays();
      for (const { all, tell } of watching) {
        const changed = [...all].flatMap(([target, was]) => {
          const size = target === front[depth] ? front[depth].size() : { width: 0, height: 0 };
          if ((target as typeof front.nb).isConnected && target !== front[depth]) return [];
          if (`${size.width} ${size.height}` === was) return [];
          all.set(target, `${size.width} ${size.height}`);
          return [{ target, contentRect: size }];
        });
        if (changed.length) tell(changed);
      }
    }
    front.lays();
  };
  const goes = async (ms: number) => {
    for (let k = 0; k < ms / 16; k++) await frame();
  };
  const bench = { lesson: { id: 'l1' } };
  /** Where a tab that has just come to the front is to be put back to, until the page does so (pagetabs.tsx, `Placed`); and the cells put back. */
  let due: { tab: string; scroll: number; cell: string | null } | null = null;
  const cells: string[] = [];
  const focus = { chosen: null, hold: (cell: string) => void cells.push(cell), back: (cell: string) => void cells.push(cell) };
  const { openAsk, closeAsk } = pageOpening({ app, bench, focus, paged: () => true, see: false, say: () => {}, tabbing: () => ({ closed: () => {}, show: () => false, back: () => due }), pageNow: () => ({ querySelector: () => front.nb }) } as unknown as Parameters<typeof pageOpening>[0]);
  return {
    goes,
    opens: async () => (openAsk(), await goes(1600)),
    closes: async () => (closeAsk(), await goes(1600)),
    openAsk,
    closeAsk,
    /** A tab comes to the front that was left scrolled to `to`: it is drawn from its top, and is still to be put back. */
    comes: (to: number, cell: string | null = null) => void ((front.nb.scrollTop = 0), (due = { tab: 'notebook', scroll: to, cell })),
    /** The page puts it back, once. */
    places: () => void (due && (front.nb.scrollTo({ top: due.scroll }), (due = null))),
    cells,
    scroll: (to: number) => void (front.nb.scrollTop = to),
    most: () => front.most(),
    at: () => ({ ...front.first(), scroll: front.nb.scrollTop, under: front.under(), room: room() }),
    hears: (kind: string, event: object) => heard[kind]?.forEach((one) => one(event)),
  };
}

const WAYS = [{}, { calm: true }, { anchors: true }, { anchors: true, calm: true }];
const PLACES = [['the middle', 0.45], ['near the end', 0.93], ['the end', 1], ['the top', 0]] as const;

test('in a small window the paragraph at the top is the same before Ask is opened, while it is open, and after it is closed', async () => {
  const wrong: string[] = [];
  for (const wide of [780, 900, 1000, 1040, 1060, 1100, 1160, 1280])
    for (const index of [true, false])
      for (const way of WAYS)
        for (const [name, share] of PLACES) {
          // Side by side all along, as at 1280 with the index folded, it is kept by its pixels: that is a test of its own, below.
          if (fitsBeside(wide - (index ? INDEX : 0) - ASK)) continue;
          const said = `${wide} px, the index ${index ? 'open' : 'folded'}, ${name}, ${JSON.stringify(way)}`;
          const one = page({ wide, index, ...way });
          await one.goes(300);
          one.scroll(share * one.most());
          await one.goes(300);
          const before = one.at();
          await one.opens();
          const open = one.at();
          if (open.under && open.paragraph !== before.paragraph) wrong.push(`open: ${said}: paragraph ${before.paragraph}, then ${open.paragraph}`);
          await one.closes();
          const after = one.at();
          assert.equal(after.under, before.under, said);
          if (after.paragraph !== before.paragraph || Math.abs(after.scroll - before.scroll) > 1) wrong.push(`closed: ${said}: paragraph ${before.paragraph} at ${before.scroll}, then ${after.paragraph} at ${after.scroll}`);
        }
  assert.deepEqual(wrong, []);
});

test('at no moment as Ask opens or closes is the lesson wider than its room, nor wider than both before and after', async () => {
  for (const [index, wides] of [[true, [780, 900, 1000, 1047, 1060, 1100, 1146, 1160, 1200, 1280, 1440]], [false, [780, 800, 860, 1000, 1140]]] as const)
    for (const wide of wides)
      for (const way of WAYS) {
        const one = page({ wide, index, ...way });
        await one.goes(300);
        one.scroll(0.6 * one.most());
        for (const [name, does] of [['opening', one.openAsk], ['closing', one.closeAsk]] as const) {
          const before = one.at().w;
          const seen: { w: number; room: number }[] = [];
          does();
          for (let ms = 0; ms < 800; ms += 16) (await one.goes(16), seen.push(one.at()));
          const after = seen.at(-1)!.w;
          for (const [k, { w, room }] of seen.entries())
            assert.ok(w <= room && w <= Math.max(before, after), `${wide} px, the index ${index ? 'open' : 'folded'}, ${JSON.stringify(way)}, ${name}, frame ${k}: ${w} in a room of ${room}, from ${before} to ${after}`);
        }
      }
});

test('where the two just do not fit side by side with Ask closed, the output stays under the lesson at every frame of Ask’s opening and closing, and what is at the top stays', async () => {
  const wrong: string[] = [];
  for (const room of [758, 759])
    for (const way of WAYS)
      for (const [name, share] of PLACES) {
        const one = page({ wide: room + INDEX, ...way });
        await one.goes(300);
        one.scroll(share * one.most());
        await one.goes(300);
        const before = one.at();
        assert.deepEqual([before.room, before.under], [room, true]);
        for (const [does, act] of [['opening', one.openAsk], ['closing', one.closeAsk]] as const) {
          act();
          for (let k = 0; k < 60; k++) {
            await one.goes(16);
            const { under, paragraph } = one.at();
            if (!under || paragraph !== before.paragraph) wrong.push(`a room of ${room}, ${name}, ${JSON.stringify(way)}, ${does}, frame ${k}: ${under ? 'under' : 'beside'}, paragraph ${before.paragraph}, then ${paragraph}`);
          }
        }
        assert.equal(one.at().room, room);
      }
  assert.deepEqual(wrong, []);
});

test('opened and closed many times, or closed while it still slides in, the lesson does not creep', async () => {
  for (const wide of [780, 900, 1040, 1280]) {
    const one = page({ wide });
    await one.goes(300);
    one.scroll(0.6 * one.most());
    const before = one.at();
    for (let k = 0; k < 8; k++) (await one.opens(), await one.closes());
    one.openAsk();
    await one.goes(100);
    await one.closes();
    assert.ok(Math.abs(one.at().scroll - before.scroll) <= 1, `${wide} px: ${before.scroll}, then ${one.at().scroll}`);
  }
});

test('what was scrolled to while Ask was open is what is at the top once it is closed', async () => {
  for (const wide of [780, 900, 1040, 1280]) {
    const one = page({ wide });
    await one.goes(300);
    one.scroll(0.2 * one.most());
    await one.opens();
    one.scroll(0.6 * one.most());
    const read = one.at();
    await one.closes();
    assert.equal(one.at().paragraph, read.paragraph, `${wide} px`);
  }
});

test('whoever scrolls while Ask still slides in is not taken back', async () => {
  const one = page({ wide: 780 });
  await one.goes(300);
  one.scroll(0.2 * one.most());
  one.openAsk();
  await one.goes(120);
  one.hears('wheel', { target: { closest: () => null } });
  one.scroll(0.7 * one.most());
  const read = one.at();
  await one.goes(1600);
  assert.ok(one.at().paragraph >= read.paragraph - 1, `${read.paragraph}, then ${one.at().paragraph}`);
});

test('where the two fit side by side all along, and in the page of one column, the scroll is kept as it was before: by its pixels', async () => {
  for (const [wide, index] of [[1440, true], [1920, true], [1280, false], [1140, false], [700, true]] as const) {
    const one = page({ wide, index });
    await one.goes(300);
    one.scroll(0.4 * one.most());
    const { scroll } = one.at();
    await one.opens();
    assert.deepEqual([one.at().scroll, one.at().under], [scroll, false], `${wide} px, open`);
    if (wide > 760) assert.ok(fitsBeside(wide - (index ? INDEX : 0) - ASK));
    await one.closes();
    assert.equal(one.at().scroll, scroll, `${wide} px, closed`);
  }
});

test('a tab chosen over Ask comes up where it was left, whether or not anything moves, and whenever the page puts it back', async () => {
  for (const calm of [true, false])
    for (const placed of ['before Ask is closed', 'as Ask is closed', 'only by Ask’s going'] as const) {
      const one = page({ wide: 390, index: false, calm });
      const said = `${calm ? 'nothing moves' : 'it moves'}, put back ${placed}`;
      await one.goes(300);
      await one.opens();
      const left = Math.round(0.4 * one.most());
      assert.ok(left > 100, said);
      one.comes(left, 'k');
      if (placed === 'before Ask is closed') one.places();
      one.closeAsk();
      if (placed === 'as Ask is closed') one.places();
      await one.goes(1600);
      assert.equal(one.at().scroll, left, said);
      if (placed === 'only by Ask’s going') assert.deepEqual(one.cells, ['k'], said);
    }
});
