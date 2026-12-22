// The time of a page somebody else wrote, held from outside it: put ahead of all that is in the page, it stands in for the frames, timers
// and clocks the page asks for, so that any of them can be held, gone on with a step at a time, slower or faster, and begun again. The
// page need know nothing of it. One that does may name what can be changed in it, by `simControls`. What is said between the two is the
// kit's protocol of a simulation in a frame (`core/simbridge.ts`), and with it the controls, which that has no words for yet.
// Nothing here is Moonforge's own: it goes to moonglass (moonglass-285).

import { hud } from './hud.ts';
import type { SimParam, SimValue } from '../../moonglass/src/core/simulation.ts';

/** The word the two know each other by. */
export const WORD = 'moonforge';

/** Run in the page, as its first script: it is sent there as it is written, so it uses nothing that is outside it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function clock(w: any, word: string): void {
  if (w.parent === w) return;
  const frame = w.requestAnimationFrame.bind(w);
  const wait = w.setTimeout.bind(w);
  const drop = w.clearTimeout.bind(w);
  const real = w.performance.now.bind(w.performance);
  const Day = w.Date;
  const SPEEDS = [0.25, 0.5, 1, 2, 4];
  const STEP = 1000 / 60;
  let values: Record<string, unknown> = {};
  let kept: { values: Record<string, unknown>; speed: number } = { values: {}, speed: 1 };
  try {
    // Begun again, a page has what was set before: its frame's name outlives it.
    kept = { ...kept, ...(JSON.parse(w.name)[word] ?? {}) };
  } catch {
    /* the first time */
  }
  let params: { name: string; kind: string; default: unknown; range?: number[]; options?: string[]; says?: string }[] = [];
  let changed: ((name: string, value: unknown) => void) | undefined;
  let playing = true;
  let moves = false;
  let speed = SPEEDS.includes(kept.speed) ? kept.speed : 1;
  /** The page's time, when that was by the real clock, and the latest the page was told. */
  let at = real();
  let since = at;
  let seen = at;
  let owed = 0;
  let last = 0;
  /** When its last frame was, by its own time. */
  let ticked = at;
  let nth = 1e9;
  let asked: '' | 'frame' | 'timer' = '';
  let turn = 0;
  let handle: unknown;
  const began = Day.now() - at;
  const frames = new Map<number, (at: number) => void>();
  const timers = new Map<number, { due: number; every: number | null; run: () => void }>();
  const stilled = new Set<{ play(): void; pause(): void; currentTime: number }>();

  // Never the same twice: a page that waits for its clock in a loop would wait for ever on one that is held.
  const now = (): number => (seen = Math.max(seen + 0.0005, playing ? at + (real() - since) * speed : at));
  const settle = () => {
    at = now();
    since = real();
  };
  const safely = (work: () => void) => {
    try {
      work();
    } catch (error) {
      wait(() => {
        throw error;
      });
    }
  };
  const soonest = (): [number, { due: number; every: number | null; run: () => void }] | null => {
    let first: [number, { due: number; every: number | null; run: () => void }] | null = null;
    for (const one of timers) if (!first || one[1].due < first[1].due) first = one;
    return first;
  };
  const due = () => {
    for (let n = 0; n < 1000; n += 1) {
      const one = soonest();
      if (!one || one[1].due > at + 0.5) return;
      if (one[1].every === null) timers.delete(one[0]);
      else one[1].due = Math.max(one[1].due + one[1].every, at - 250);
      safely(one[1].run);
    }
  };
  const tick = (by: number) => {
    at += by;
    since = real();
    seen = at;
    ticked = at;
    due();
    const these = [...frames.values()];
    frames.clear();
    for (const one of these) safely(() => one(at));
  };
  const pump = (framed: boolean) => {
    if (framed) {
      const t = real();
      const by = last ? Math.min(t - last, 250) : STEP;
      last = t;
      // Faster is more steps and not longer ones, so that a page that counts its frames is as much faster as one that reads the clock.
      owed += speed;
      for (; owed >= 1; owed -= 1) {
        tick(by);
        if (real() - t > 40) owed = 1;
      }
      if (!frames.size) last = 0;
    } else {
      settle();
      last = 0;
      due();
    }
    wake();
  };
  const wake = () => {
    if (!playing) return;
    if (asked === 'timer') drop(handle);
    if (asked === 'frame') return;
    asked = '';
    const mine = (turn += 1);
    const go = (framed: boolean) => {
      if (mine !== turn) return;
      asked = '';
      pump(framed);
    };
    const first = soonest();
    if (frames.size) {
      if (!last) settle();
      asked = 'frame';
      frame(() => go(true));
    } else if (first) {
      asked = 'timer';
      handle = wait(() => go(false), Math.max(0, (first[1].due - now()) / speed));
    }
  };
  const moving = () => {
    wake();
    if (moves) return;
    moves = true;
    say();
  };
  const say = () => w.parent.postMessage({ [word]: 'sim', state: { playing, step: null, speed, n: null, speeds: SPEEDS }, moves, params, values }, '*');

  const add = (run: unknown, ms: unknown, every: boolean, given: unknown[]): unknown => {
    if (typeof run !== 'function') return wait(run, ms);
    const length = Math.max(every ? 4 : 1, Number(ms) || 0);
    timers.set((nth += 1), { due: now() + length, every: every ? length : null, run: () => run(...given) });
    const id = nth;
    moving();
    return id;
  };
  const clear = (id: number) => void (timers.delete(id) || drop(id));
  w.requestAnimationFrame = (run: (at: number) => void) => {
    frames.set((nth += 1), run);
    const id = nth;
    moving();
    return id;
  };
  w.cancelAnimationFrame = (id: number) => void frames.delete(id);
  w.setTimeout = (run: unknown, ms?: unknown, ...given: unknown[]) => add(run, ms, false, given);
  w.setInterval = (run: unknown, ms?: unknown, ...given: unknown[]) => add(run, ms, true, given);
  w.clearTimeout = clear;
  w.clearInterval = clear;
  Object.defineProperty(w.performance, 'now', { value: now, configurable: true, writable: true });
  const today = () => Math.round(began + now());
  w.Date = new Proxy(Day, {
    construct: (of, given, as) => Reflect.construct(of, given.length ? given : [today()], as),
    apply: () => new Day(today()).toString(),
    get: (of, name) => (name === 'now' ? today : Reflect.get(of, name)),
  });

  const drawn = () => (w.document.getAnimations ? w.document.getAnimations() : []);
  const play = (on: boolean) => {
    if (on === playing) return;
    if (!on) {
      settle();
      playing = false;
      turn += 1;
      asked = '';
      drop(handle);
      last = 0;
      for (const one of drawn()) if (one.playState === 'running') stilled.add(one), one.pause();
      return;
    }
    playing = true;
    since = real();
    owed = 0;
    for (const one of stilled) safely(() => one.play());
    stilled.clear();
    wake();
  };
  const step = () => {
    play(false);
    const first = soonest();
    // With no picture asked for, the next thing that happens is the step.
    // Held between two frames, it is a whole step from the last of them, and no more.
    const left = ticked + STEP - at;
    const by = frames.size || !first ? (left > 0 ? left : STEP) : Math.max(STEP, first[1].due - at);
    for (const one of stilled) safely(() => void (one.currentTime += by));
    tick(by);
  };
  const fits = (one: (typeof params)[number], value: unknown): unknown => {
    if (one.kind === 'press') return undefined;
    if (one.kind === 'flag') return typeof value === 'boolean' ? value : undefined;
    if (one.kind === 'choice') return (one.options ?? []).includes(value as string) ? value : undefined;
    if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
    return one.range ? Math.min(one.range[1]!, Math.max(one.range[0]!, value)) : value;
  };
  const keep = () => void (w.name = JSON.stringify({ [word]: { values, speed } }));
  /** What a held page shows again: after a change, or after it was given another size, which empties a canvas. */
  const again = () => void (!playing && frame(() => frame(() => !playing && tick(0))));

  w.simControls = (given: typeof params, heard?: typeof changed) => {
    params = (Array.isArray(given) ? given : []).filter((one) => one && typeof one.name === 'string' && ['number', 'flag', 'choice', 'press'].includes(one.kind)).slice(0, 24);
    changed = heard;
    // The same object for as long as the page is there: it is read as the page runs.
    values = {};
    for (const one of params) if (one.kind !== 'press') values[one.name] = fits(one, kept.values[one.name]) ?? one.default;
    say();
    return values;
  };
  w.addEventListener('resize', again);
  w.addEventListener('message', ({ source, data }: { source: unknown; data: Record<string, unknown> | null }) => {
    if (source !== w.parent || !data || data[word] !== 'sim' || 'state' in data) return;
    if (data.do === 'play') play(true);
    else if (data.do === 'pause') play(false);
    else if (data.do === 'toggle') play(!playing);
    else if (data.do === 'step') step();
    else if (data.do === 'speed' && SPEEDS.includes(data.value as number)) {
      settle();
      speed = data.value as number;
      owed = 0;
      for (const one of drawn()) one.playbackRate = speed;
      keep();
      if (asked === 'timer') wake();
    } else if (data.do === 'restart') {
      keep();
      w.location.reload();
      return;
    } else if (data.do === 'press') {
      const one = params.find(({ name, kind }) => name === data.name && kind === 'press');
      if (one && changed) safely(() => changed!(one.name, true));
      again();
    } else if (data.do === 'set') {
      const one = params.find(({ name }) => name === data.name);
      const value = one && fits(one, data.to);
      if (one && value !== undefined && values[one.name] !== value) {
        values[one.name] = value;
        keep();
        if (changed) safely(() => changed!(one.name, value));
        again();
      }
    }
    say();
  });
}

/** The page with its time held: after its doctype, so that it is read as it was, and before anything of it runs. */
export function clocked(html: string): string {
  const [doctype] = /^\s*(<!doctype[^>]*>)?/i.exec(html)!;
  // How it is shown comes first: it goes by the real clock, whatever the page's is held at.
  const script = [hud, clock].map((one) => `(${one.toString()})(window,${JSON.stringify(WORD)})`).join(';').replace(/<\/(script)/gi, '<\\/$1');
  return `${doctype}<meta charset="utf-8"><script>${script}</script>${html.slice(doctype.length)}`;
}

/** What a page said of itself beside its state, each part looked at: it is somebody else's page. */
export function partsHeard(data: unknown): { moves: boolean; params: SimParam[]; values: Record<string, SimValue>; presses: string[] } {
  const said = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
  const params: SimParam[] = [];
  const values: Record<string, SimValue> = {};
  const presses: string[] = [];
  const given = said.values && typeof said.values === 'object' ? (said.values as Record<string, unknown>) : {};
  for (const one of Array.isArray(said.params) ? said.params.slice(0, 24) : []) {
    if (!one || typeof one.name !== 'string' || !one.name || one.name.length > 60 || params.some(({ name }) => name === one.name)) continue;
    const { name, kind } = one;
    const says = typeof one.says === 'string' ? one.says.slice(0, 200) : undefined;
    const value = given[name] ?? one.default;
    if (kind === 'press' && presses.length < 6 && !presses.includes(name)) presses.push(name);
    if (kind === 'flag') {
      params.push({ name, kind, default: one.default === true, says });
      values[name] = value === true;
    } else if (kind === 'choice' && Array.isArray(one.options) && one.options.length && one.options.every((of: unknown) => typeof of === 'string')) {
      const options = one.options.slice(0, 24) as string[];
      params.push({ name, kind, options, default: options.includes(one.default) ? one.default : options[0]!, says });
      values[name] = options.includes(value as string) ? (value as string) : options[0]!;
    } else if (kind === 'number' && Array.isArray(one.range) && number(one.range[0]) && number(one.range[1]) && one.range[0] < one.range[1]) {
      const [least, most, by] = one.range as number[];
      const range = number(by) && by > 0 ? ([least!, most!, by] as const) : ([least!, most!] as const);
      params.push({ name, kind, range, default: number(one.default) ? one.default : least!, says });
      values[name] = number(value) ? value : least!;
    }
  }
  return { moves: said.moves === true, params, values, presses };
}
