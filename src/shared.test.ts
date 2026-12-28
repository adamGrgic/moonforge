// Two windows of one part that write the same text, as each way of keeping it has them: through the app's server (ask/link.ts), which
// is played here by what server/src/kept.rs does, and with none, by a browser whose store is seen late from another window.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { AGAIN, againOf, askAgain, bothProgress, DONE, doneIn, isProgress, markDone, markRight, RIGHT, rightIn, unmarkRight } from './progress.ts';
import { revisionOf } from './revision.ts';
import type { Shared } from './shared.ts';
import { draftsIn, putProgress, sharedHere, stepIn, withDraft } from './shared.ts';

const tick = () => new Promise((then) => setImmediate(then));
/** Until all that was sent is answered and told. */
const quiet = async () => {
  for (let n = 0; n < 200; n += 1) await tick();
};

/** A page says who it is by an id its module makes: each window here has a module of its own. */
const PAGES = (await Promise.all([1, 2, 3, 4].map((n) => import(`./ask/link.ts?window=${n}`)))) as (typeof import('./ask/link.ts'))[];

/** Something windows are opened in, and what is kept there. */
interface Around {
  /** Whether the windows stop hearing of each other's writes: only what goes through the server can be made to. */
  deaf?: (is: boolean) => void;
  window: () => Shared;
  kept: (key: string) => string | undefined;
  /** From now on what is asked is done and its answer is lost on its way, or is answered again. */
  loses: (is: boolean) => void;
}

interface Served extends Around {
  down: (is: boolean) => void;
  deaf: (is: boolean) => void;
  holds: (is: boolean) => void;
  /** The news of one window, by its number from 0, breaks, or opens: what is written while it is broken that window is never told. */
  breaks: (window: number, is: boolean) => void;
  /** A window that comes in as the page does, by the server alone. Its news opens once `breaks` says so. */
  arrives: () => ReturnType<(typeof PAGES)[number]['arrive']>;
  /** From now on what is asked is done at once, and its answer waits until it is let go. */
  slow: (what: 'reads' | 'writes', is: boolean) => void;
  /** Whether reading all that is kept is refused. */
  unread: (is: boolean) => void;
  /** All that was asked, a line each, as `GET /api/kept`. */
  asked: string[];
}

/** The app's server, as far as what is kept: a write is compared and done in one turn, and told to every page in that order. */
function served(begun: Record<string, string> = {}): Served {
  const files = new Map(Object.entries(begun));
  const asked: string[] = [];
  const waiting: Record<'reads' | 'writes', (() => void)[] | null> = { reads: null, writes: null };
  const letGo = (what: 'reads' | 'writes') => waiting[what] && new Promise<void>((then) => void waiting[what]!.push(then));
  let unread = false;
  const streams: { onmessage?: (said: { data: string }) => void; onopen?: () => void; readyState: number }[] = [];
  let down = false;
  let loses = false;
  /** Whether what is written is told to nobody; and what waits to be told, where it is told late. */
  let deaf = false;
  let waits: (() => void)[] | null = null;
  class Stream {
    static OPEN = 1;
    readyState = 1;
    constructor() {
      streams.push(this);
    }
  }
  globalThis.EventSource = Stream as unknown as typeof EventSource;
  globalThis.fetch = (async (path: string, { method, headers, body }: { method: string; headers: Record<string, string>; body: string }) => {
    asked.push(`${method} ${path}`);
    await tick();
    if (down) throw new Error('no answer');
    if (path === '/api/app') return { ok: true, status: 200, json: async () => ({ in: true }) };
    if (method === 'GET') {
      const [all, refused] = [Object.fromEntries(files), unread];
      await letGo('reads');
      await tick();
      return refused ? { ok: false, status: 409, json: async () => ({ code: 1007, says: 'It could not be read.' }) } : { ok: true, status: 200, json: async () => all };
    }
    const key = path.slice('/api/kept/'.length);
    const there = files.get(key);
    const from = headers['x-from'];
    let answer: object = { written: true };
    if (from !== undefined && there !== undefined && revisionOf(there) !== from) answer = { written: false, there };
    else {
      files.set(key, body);
      const data = JSON.stringify({ key, value: body, by: headers['x-page'] });
      // One whose news is broken as it is written is not told of it, nor one whose news breaks before it comes.
      const hearing = streams.filter((one) => one.readyState === 1);
      const tells = () => hearing.forEach((one) => one.readyState === 1 && one.onmessage?.({ data }));
      if (waits) waits.push(tells);
      else if (!deaf) void tick().then(tells);
    }
    const lost = loses;
    await letGo('writes');
    await tick();
    if (lost) throw new Error('no answer');
    return { ok: true, status: 200, json: async () => answer };
  }) as unknown as typeof fetch;
  return {
    window: () => PAGES[streams.length]!.keptThere(Object.fromEntries(files)),
    kept: (key) => files.get(key),
    loses: (is) => void (loses = is),
    deaf: (is) => void (deaf = is),
    holds: (is) => {
      const told = waits ?? [];
      waits = is ? told : null;
      if (!is) for (const one of told) one();
    },
    down: (is) => {
      down = is;
      if (!is) for (const one of streams) if (one.readyState === 1) one.onopen?.();
    },
    breaks: (window, is) => {
      streams[window]!.readyState = is ? 0 : 1;
      if (!is) streams[window]!.onopen?.();
    },
    arrives: () => {
      Object.assign(globalThis, { location: { protocol: 'http:', hash: '' } });
      const coming = PAGES[streams.length]!.arrive();
      Reflect.deleteProperty(globalThis, 'location');
      return coming;
    },
    slow: (what, is) => {
      const waited = waiting[what] ?? [];
      waiting[what] = is ? waited : null;
      if (!is) for (const then of waited) then();
    },
    unread: (is) => void (unread = is),
    asked,
  };
}

/** A browser with no server: its store is written at once in the window that writes, and seen in another only a while later; its
 *  database does one transaction after another. */
function browser(begun: Record<string, string> = {}, room = Infinity): Around {
  const store = new Map(Object.entries(begun));
  const texts = new Map<string, string>();
  const windows: { cache: Map<string, string>; heard?: (key: string, value: string) => void }[] = [];
  let loses = false;
  let last: Promise<void> = Promise.resolve();
  const transaction = () => {
    const asks: (() => void)[] = [];
    const step: { oncomplete?: () => void; objectStore: () => object } = {
      objectStore: () => ({
        get: (key: string) => {
          const asked: { result?: string; onsuccess?: () => void } = {};
          asks.push(() => ((asked.result = texts.get(key)), asked.onsuccess?.()));
          return asked;
        },
        put: (text: string, key: string) => void asks.push(() => void texts.set(key, text)),
      }),
    };
    last = last.then(async () => {
      for (await tick(); asks.length; await tick()) asks.shift()!();
      step.oncomplete?.();
    });
    return step;
  };
  const database = { open: () => {
    const asked: { result: object; onsuccess?: () => void } = { result: { transaction } };
    void tick().then(() => asked.onsuccess?.());
    return asked;
  } } as unknown as IDBFactory;
  return {
    window: () => {
      const me: (typeof windows)[number] = { cache: new Map(store) };
      windows.push(me);
      const kept: Kept = {
        read: (key) => me.cache.get(key) ?? null,
        write: (key, value) => {
          if (value.length > room) return;
          me.cache.set(key, value);
          store.set(key, value);
          for (const one of windows)
            if (one !== me)
              void (async () => {
                for (let n = 0; n < 5; n += 1) await tick();
                one.cache.set(key, value);
                one.heard?.(key, value);
              })();
        },
        lasting: true,
      };
      const step = stepIn(kept, () => database);
      const put: typeof step.put = async (key, text, from) => {
        const there = await step.put(key, text, from);
        if (loses) throw new Error('no answer');
        return there;
      };
      return sharedHere(kept, { ...step, put }, (heard) => void (me.heard = heard));
    },
    kept: (key) => store.get(key),
    loses: (is) => void (loses = is),
  };
}

const LESSON = 'What a loop is.\n\n```asm\nli t0, 1\n```\n\nThe end.\n';
const FENCED = `What a loop is.\n\n\`\`\`asm\nli t1, 7\n\`\`\`\n\n${LESSON.slice(LESSON.indexOf('```asm'))}`;
const both = [['through the server', () => served()], ['with no server', () => browser()]] as const;

/** Two windows on one part, which both have the text first. */
async function two(around: Around, text = LESSON, id = 'l-loop'): Promise<[Bench, Bench]> {
  new Bench(around.window()).write(id, text);
  await quiet();
  return [new Bench(around.window()), new Bench(around.window())];
}

test('A fence put in above a block that is being written in another window leaves both in the lesson.', async () => {
  for (const [how, around] of both) {
    const [one, other] = await two(around());
    // The block is typed in a letter at a time while the fence is put in, and neither has heard of the other.
    for (const typed of ['li t0, 12', 'li t0, 123']) one.write('l-loop', one.codeOf('l-loop').replace(/li t0, \d+/, typed));
    other.write('l-loop', FENCED);
    await tick();
    one.write('l-loop', one.codeOf('l-loop').replace(/li t0, \d+/, 'li t0, 1234'));
    await quiet();
    const now = FENCED.replace('li t0, 1\n', 'li t0, 1234\n');
    assert.deepEqual([one.codeOf('l-loop'), other.codeOf('l-loop')], [now, now], how);
    assert.deepEqual([one.draftsOf('l-loop'), other.draftsOf('l-loop'), one.refusal, other.refusal], [[], [], null, null], how);
  }
});

test('two windows that both write for the first time in a lesson as it came leave both changes in it', async () => {
  for (const [how, around] of both) {
    const place = around();
    const [one, other] = [new Bench(place.window()), new Bench(place.window())];
    const came = one.codeOf('l-loop');
    one.write('l-loop', `Above.\n\n${came}`);
    other.write('l-loop', `${came}\n\nBelow.`);
    await quiet();
    assert.deepEqual([one.codeOf('l-loop'), other.codeOf('l-loop')], Array(2).fill(`Above.\n\n${came}\n\nBelow.`), how);
  }
});

test('A write made from an older text is refused, and both texts are kept.', async () => {
  // In one window: whoever held the text from before is told, and what they wrote is kept as a draft.
  const bench = new Bench(browser().window());
  bench.write('loop', 'li t0, 1');
  bench.write('loop', 'li t0, 2');
  assert.deepEqual(bench.write('loop', 'li t0, 3', 'li t0, 1'), { written: false, text: 'li t0, 2' });
  assert.equal(bench.codeOf('loop'), 'li t0, 2');
  assert.deepEqual(bench.draftsOf('loop'), ['li t0, 3']);
  assert.equal(bench.refusal, 'loop.s was changed elsewhere while you wrote, in the same place. The newer text stands, and yours is kept beside it.');
  bench.open('list');
  assert.equal(bench.refusal, null);
  // An agent's is refused also where it could be put together, and is its own to write again: no draft is made of it.
  bench.write('loop', 'li t0, 2\nli t1, 1');
  assert.deepEqual(bench.write('loop', 'li t2, 0\nli t0, 2', 'li t0, 2', 'agent'), { written: false, text: 'li t0, 2\nli t1, 1' });
  assert.deepEqual(bench.draftsOf('loop'), ['li t0, 3']);
  // From two windows: one of the two stands in both, and the other is kept, and only who wrote it is told.
  for (const [how, around] of both) {
    const place = around();
    const [one, other] = await two(place, 'li t0, 1', 'loop');
    one.write('loop', 'li t0, 2');
    other.write('loop', 'li t0, 3');
    await quiet();
    assert.deepEqual([one.codeOf('loop'), other.codeOf('loop'), place.kept('moonforge.code.loop')], Array(3).fill('li t0, 2'), how);
    assert.deepEqual([one.draftsOf('loop'), other.draftsOf('loop')], [['li t0, 3'], ['li t0, 3']], how);
    assert.equal(one.refusal, null, how);
    assert.match(other.refusal!, /^loop\.s was changed elsewhere while you wrote/, how);
    assert.deepEqual(new Bench(place.window()).draftsOf('loop'), ['li t0, 3'], 'also after the app is opened again');
  }
});

test('Undo of an agent\'s change keeps what was typed after it.', () => {
  const bench = new Bench(browser().window());
  const was = 'li t0, 1\nli t1, 1\nadd t2, t0, t1';
  const wrote = 'li t0, 5\nli t1, 1\nadd t2, t0, t1';
  bench.write('loop', was);
  bench.write('loop', wrote, was, 'agent');
  bench.write('loop', `${wrote}\nadd t2, t2, t2`);
  assert.deepEqual(bench.takeBack('loop', was, wrote), { written: true, text: `${was}\nadd t2, t2, t2` });
  assert.equal(bench.codeOf('loop'), `${was}\nadd t2, t2, t2`);
  // Typed within what the agent wrote, the two cannot be told apart: nothing is taken out, and the text from before is kept.
  bench.write('loop', wrote);
  bench.write('loop', wrote.replace('t0, 5', 't0, 55'));
  assert.equal(bench.takeBack('loop', was, wrote).written, false);
  assert.equal(bench.codeOf('loop'), wrote.replace('t0, 5', 't0, 55'));
  assert.deepEqual(bench.draftsOf('loop'), [was]);
  assert.match(bench.refusal!, /so Undo took nothing out/);
});

test('Two windows with no server that write at once lose neither text.', async () => {
  const lines = (n: number, m: number) => [`# one ${n}`, 'li t0, 1', 'li t1, 1', `# other ${m}`].join('\n');
  const place = browser();
  const [one, other] = await two(place, lines(0, 0), 'loop');
  // Each writes on its own line, at every distance from the other's write that there is.
  for (let n = 1; n <= 40; n += 1) {
    one.write('loop', one.codeOf('loop').replace(/# one \d+/, `# one ${n}`));
    for (let wait = 0; wait < n % 20; wait += 1) await tick();
    other.write('loop', other.codeOf('loop').replace(/# other \d+/, `# other ${n}`));
    for (let wait = 0; wait < n % 3; wait += 1) await tick();
  }
  await quiet();
  assert.deepEqual([one.codeOf('loop'), other.codeOf('loop'), place.kept('moonforge.code.loop')], Array(3).fill(lines(40, 40)));
  assert.deepEqual(one.draftsOf('loop'), []);
  // And on one line, three at once: one stands, and the two others are kept, whoever else was refused at the same moment.
  const third = new Bench(place.window());
  [one, other, third].forEach((bench, n) => bench.write('loop', `li t${n}, 9`));
  await quiet();
  const all = [one, other, third];
  assert.equal(new Set(all.map((bench) => bench.codeOf('loop'))).size, 1);
  for (const bench of all) assert.deepEqual([bench.codeOf('loop'), ...bench.draftsOf('loop')].sort(), ['li t0, 9', 'li t1, 9', 'li t2, 9']);
});

test('what this browser kept before texts were compared is there, and is written on from', async () => {
  const place = browser({ 'moonforge.code.loop': 'li t0, 4' });
  const bench = new Bench(place.window());
  assert.equal(bench.codeOf('loop'), 'li t0, 4');
  bench.write('loop', 'li t0, 5');
  await quiet();
  assert.deepEqual([place.kept('moonforge.code.loop'), new Bench(place.window()).codeOf('loop'), bench.refusal], ['li t0, 5', 'li t0, 5', null]);
});

test('a new text there is no room for is not there, as whoever keeps it looks', () => {
  const kept = browser({}, 10).window();
  kept.write('moonforge.code.new', 'longer than there is room for');
  assert.equal(kept.read('moonforge.code.new'), null);
  kept.write('moonforge.code.new', 'short');
  assert.equal(kept.read('moonforge.code.new'), 'short');
});

test('where a browser has no database, a text is compared with its store', async () => {
  const held = new Map([['moonforge.code.loop', 'a']]);
  const kept: Kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const { put, look } = stepIn(kept, () => undefined);
  assert.equal(await put('moonforge.code.loop', 'b', 'x'), 'a');
  assert.equal(await put('moonforge.code.loop', 'b', 'a'), null);
  assert.equal(await look('moonforge.code.loop'), 'b');
});

test('what was written while the server did not answer is sent once it does, and put together with what others wrote', async () => {
  const place = served();
  const [one, other] = await two(place, 'a\nb\nc', 'loop');
  place.down(true);
  one.write('loop', 'A\nb\nc');
  await quiet();
  assert.equal(place.kept('moonforge.code.loop'), 'a\nb\nc');
  place.down(false);
  other.write('loop', 'a\nb\nC');
  await quiet();
  assert.deepEqual([one.codeOf('loop'), other.codeOf('loop'), place.kept('moonforge.code.loop')], Array(3).fill('A\nb\nC'));
});

// ——— The two lists of progress.ts ———

const ways = [['through the server', (begun?: Record<string, string>) => served(begun)], ['with no server', (begun?: Record<string, string>) => browser(begun)]] as const;
const LINES = ['c:first:l-loop', 'c:first:l-list'] as const;
const sorted = (all: Iterable<string>) => [...all].sort();
const done = (kept: Shared) => sorted(doneIn(kept.read(DONE)));
/** A part's own store, whose list of files that were right is its own. */
const partOf = (kept: Shared) => keptIn(kept, 'mine');
const right = (kept: Shared) => sorted(rightIn(partOf(kept).read(RIGHT)));
const PART_RIGHT = 'moonforge.p.mine.right';
/** All that a window says of what it could not keep as it was written: a text refused, and a change that will not be taken. */
function saidBy(kept: Shared): string[] {
  const said: string[] = [];
  kept.refused?.((key) => said.push(key));
  kept.saving?.listen({ late: () => {}, untaken: (key, why) => void (why !== null && said.push(key)) });
  return said;
}

test('two lessons finished at once in two windows are both done in both', async () => {
  for (const begun of [undefined, { [DONE]: '["c:first:l-old"]' }])
    for (const [how, around] of ways) {
      const place = around(begun);
      const [one, other] = [place.window(), place.window()];
      const said = [saidBy(one), saidBy(other)];
      markDone(one, LINES[0]);
      markDone(other, LINES[1]);
      assert.ok(doneIn(one.read(DONE)).has(LINES[0]), 'done at once in the window it was finished in');
      await quiet();
      const all = sorted([...LINES, ...(begun ? ['c:first:l-old'] : [])]);
      assert.deepEqual([done(one), done(other), sorted(doneIn(place.kept(DONE)!)), done(place.window())], Array(4).fill(all), how);
      assert.deepEqual(said, [[], []], how);
      assert.equal(place.kept('moonforge.draft.done'), undefined);
    }
});

test('a file taken out of those that were right in one window as another is added in the other stays out, and the other is in', async () => {
  for (const [how, around] of ways)
    for (const first of ['out', 'in']) {
      const place = around({ [PART_RIGHT]: '["loop","list"]' });
      const [one, other] = [place.window(), place.window()];
      const said = [saidBy(one), saidBy(other)];
      const acts = [() => unmarkRight(partOf(one), 'loop'), () => markRight(partOf(other), 'sum')];
      for (const act of first === 'out' ? acts : acts.reverse()) act();
      await quiet();
      assert.deepEqual([right(one), right(other), sorted(rightIn(place.kept(PART_RIGHT)!))], Array(3).fill(['list', 'sum']), `${how}, ${first} first`);
      // And what is written after it brings nothing back.
      markRight(partOf(one), 'more');
      await quiet();
      assert.deepEqual([right(one), right(other)], Array(2).fill(['list', 'more', 'sum']), how);
      assert.deepEqual(said, [[], []], how);
    }
});

test('a lesson done, a file added and one taken out whose answer was lost are sent again, and nothing of the other window is lost by it', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const [how, around] of ways)
    for (const loser of ['one', 'other', 'both'])
      for (const deaf of how === 'through the server' ? [false, true] : [false]) {
        const place = around({ [PART_RIGHT]: '["loop","list"]' });
        const [one, other] = [place.window(), place.window()];
        const said = [saidBy(one), saidBy(other)];
        const acts = [() => (markDone(one, LINES[0]), unmarkRight(partOf(one), 'loop')), () => (markDone(other, LINES[1]), markRight(partOf(other), 'sum'))];
        if (loser === 'other') acts.reverse();
        place.loses(true);
        place.deaf?.(deaf);
        acts[0]!();
        if (loser === 'both') acts[1]!();
        await quiet();
        place.loses(false);
        place.deaf?.(false);
        if (loser !== 'both') acts[1]!();
        await quiet();
        t.mock.timers.tick(1000);
        await quiet();
        t.mock.timers.tick(2000);
        await quiet();
        const what = `${how}, lost by ${loser}${deaf ? ', and not told of either' : ''}`;
        assert.deepEqual(sorted(doneIn(place.kept(DONE)!)), sorted(LINES), what);
        assert.deepEqual(sorted(rightIn(place.kept(PART_RIGHT)!)), ['list', 'sum'], what);
        assert.deepEqual([done(place.window()), right(place.window())], [sorted(LINES), ['list', 'sum']], what);
        if (!deaf) assert.deepEqual([done(one), done(other), right(one), right(other)], [sorted(LINES), sorted(LINES), ['list', 'sum'], ['list', 'sum']], what);
        assert.deepEqual(said, [[], []], what);
      }
});

test('a file put in and taken out again while no answer came is out, though another window wrote after it was put in', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const [how, around] of ways) {
    const place = around({ [PART_RIGHT]: '["list"]' });
    const [one, other] = [place.window(), place.window()];
    place.loses(true);
    place.deaf?.(true);
    markRight(partOf(one), 'loop');
    await quiet();
    place.loses(false);
    markRight(partOf(other), 'sum');
    await quiet();
    place.deaf?.(false);
    unmarkRight(partOf(one), 'loop');
    await quiet();
    t.mock.timers.tick(1000);
    await quiet();
    assert.deepEqual([right(one), sorted(rightIn(place.kept(PART_RIGHT)!))], Array(2).fill(['list', 'sum']), how);
  }
});

test('a file whose answer was lost, and that another window took out since, is not put in again where its writing was told of', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const place = served({ [PART_RIGHT]: '["list"]' });
  const [one, other] = [place.window(), place.window()];
  place.loses(true);
  markRight(partOf(one), 'loop');
  await quiet();
  place.loses(false);
  assert.deepEqual(right(other), ['list', 'loop']);
  unmarkRight(partOf(other), 'loop');
  await quiet();
  t.mock.timers.tick(1000);
  await quiet();
  assert.deepEqual([right(one), right(other), place.kept(PART_RIGHT)], [['list'], ['list'], '["list"]']);
});

test('where the server tells of the writes long after it answered them, both windows have both lessons in the end', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const place = served({ [DONE]: '["c:first:l-old"]' });
  const [one, other] = [place.window(), place.window()];
  place.holds(true);
  markDone(one, LINES[0]);
  markDone(other, LINES[1]);
  for (let n = 0; n < 3; n += 1) {
    await quiet();
    t.mock.timers.tick(1000);
  }
  await quiet();
  const all = sorted([...LINES, 'c:first:l-old']);
  assert.deepEqual(sorted(doneIn(place.kept(DONE)!)), all);
  place.holds(false);
  await quiet();
  assert.deepEqual([done(one), done(other)], [all, all]);
});

test('three windows that finish lessons and take files out, at any distance from one another and with answers lost, lose none and bring none back', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let at = 7;
  const chance = () => (at = (at * 48271) % 2147483647) / 2147483647;
  for (const [how, around] of ways)
    for (let round = 0; round < 12; round += 1) {
      const place = around(round % 2 ? { [DONE]: '["c:first:l-old"]', [PART_RIGHT]: '["old"]' } : {});
      const windows = [place.window(), place.window(), place.window()];
      const said = windows.map(saidBy);
      const lessons = new Set(round % 2 ? ['c:first:l-old'] : []);
      const files = new Set(round % 2 ? ['old'] : []);
      for (let n = 0; n < 30; n += 1) {
        const who = Math.floor(chance() * 3);
        place.loses(chance() < 0.3);
        // Each window has files of its own, so what is to be there in the end does not hang on who came first.
        const [line, file] = [`c:first:l-${who}-${n}`, `f${who}${Math.floor(chance() * 3)}`];
        markDone(windows[who]!, line);
        lessons.add(line);
        if (chance() < 0.5) (markRight(partOf(windows[who]!), file), files.add(file));
        else (unmarkRight(partOf(windows[who]!), file), files.delete(file));
        for (let wait = Math.floor(chance() * 12); wait > 0; wait -= 1) await tick();
        if (chance() < 0.2) t.mock.timers.tick(1000);
      }
      place.loses(false);
      for (let n = 0; n < 4; n += 1) {
        await quiet();
        t.mock.timers.tick(30_000);
      }
      await quiet();
      assert.deepEqual([sorted(doneIn(place.kept(DONE)!)), ...windows.map(done)], Array(4).fill(sorted(lessons)), `${how}, round ${round}`);
      assert.deepEqual([sorted(rightIn(place.kept(PART_RIGHT) ?? null)), ...windows.map(right)], Array(4).fill(sorted(files)), `${how}, round ${round}`);
      assert.deepEqual(said, [[], [], []]);
    }
});

test('an install whose lists are only in the browser\'s store, from before they were compared, keeps all that is in them', async () => {
  const place = browser({ [DONE]: '["c:first:l-old"]', [RIGHT]: '["old","loop"]' });
  const [one, other] = [place.window(), place.window()];
  assert.deepEqual(done(one), ['c:first:l-old']);
  markDone(one, LINES[0]);
  unmarkRight(one, 'loop');
  markRight(other, 'sum');
  markDone(other, LINES[1]);
  await quiet();
  const all = sorted([...LINES, 'c:first:l-old']);
  assert.deepEqual([done(one), done(other), done(place.window())], [all, all, all]);
  assert.deepEqual([one, other, place.window()].map((kept) => sorted(rightIn(kept.read(RIGHT)))), Array(3).fill(['old', 'sum']));
});

test('the first write of a list to the database is compared with the store, and is not taken for the first there is', async () => {
  const kept: Kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const held = new Map([[DONE, '["old"]'], ['moonforge.code.loop', 'a']]);
  const inDatabase = new Map<string, string>();
  const step: { oncomplete?: () => void; objectStore: () => object } = {
    objectStore: () => ({
      get: (key: string) => {
        const asked: { result?: string; onsuccess?: () => void } = { result: inDatabase.get(key) };
        void tick().then(() => (asked.onsuccess?.(), step.oncomplete?.()));
        return asked;
      },
      put: (text: string, key: string) => void inDatabase.set(key, text),
    }),
  };
  const opening: { result: object; onsuccess?: () => void } = { result: { transaction: () => step } };
  const { put } = stepIn(kept, () => ({ open: () => (void tick().then(() => opening.onsuccess?.()), opening) }) as unknown as IDBFactory);
  assert.equal(await put(DONE, '["new"]', null), '["old"]');
  assert.deepEqual([held.get(DONE), inDatabase.has(DONE)], ['["old"]', false]);
  assert.equal(await put(DONE, '["old","new"]', '["old"]'), null);
  assert.deepEqual([held.get(DONE), inDatabase.get(DONE)], Array(2).fill('["old","new"]'));
});

test('two lists of progress always fit together, and one that comes to what is kept is that very text', () => {
  assert.deepEqual(JSON.parse(bothProgress(['["a","b"]'], '["b","c"]', '["a","b","d"]')), ['b', 'd', 'c']);
  assert.equal(bothProgress(['["a"]'], '["a"]', '["b", "a"]'), '["b", "a"]');
  assert.equal(bothProgress([null], '["a"]', '[ "a" ]'), '[ "a" ]');
  // Put in, sent with no answer, and taken out: whether it was written or not, it is out.
  assert.equal(bothProgress(['[]', '["a"]'], '[]', '["a"]'), '[]');
  // What cannot be read has nothing in it, as everywhere else.
  assert.equal(bothProgress([null], '["a"]', 'nonsense'), '["a"]');
  assert.deepEqual([DONE, RIGHT, PART_RIGHT, 'moonforge.code.right', 'moonforge.rights', 'moonforge.p.mine.tree'].map(isProgress), [true, true, true, false, false, false]);
});

test('a file that is to be answered again is so in every window, and in none once it is right again in one', async () => {
  for (const [how, around] of ways) {
    const place = around({ [PART_RIGHT]: '["loop","list"]' });
    const [one, other] = [place.window(), place.window()];
    const windows = [one, other];
    const again = () => windows.map((each) => [...againOf(partOf(each))]);
    askAgain(partOf(one), 'loop');
    await quiet();
    // One that is opened since reads it as it is kept.
    windows.push(place.window());
    assert.deepEqual([again(), right(other)], [Array(3).fill(['loop']), ['list']], how);
    // Both take the update at once, and one of them answers another step.
    askAgain(partOf(other), 'loop');
    markRight(partOf(other), 'sum');
    await quiet();
    assert.deepEqual([again(), right(one)], [Array(3).fill(['loop']), ['list', 'sum']], how);
    markRight(partOf(other), 'loop');
    await quiet();
    windows.push(place.window());
    assert.deepEqual([again(), right(one)], [Array(4).fill([]), ['list', 'loop', 'sum']], how);
  }
  assert.ok(isProgress(AGAIN) && isProgress('moonforge.p.mine.again') && !isProgress('moonforge.code.again'));
});

test('the command line puts a list together with what a window wrote meanwhile, and writes until it is there', async () => {
  let there = '["a","b"]';
  const others = ['["a","b","c"]', '["a","b","c","d"]'];
  const put = async (_: string, text: string, from: string | null) => {
    // Another window is quicker, twice.
    there = others.shift() ?? there;
    if (from !== there) return there;
    there = text;
    return null;
  };
  await putProgress(put, RIGHT, '["b","e"]', '["a","b"]');
  assert.deepEqual(JSON.parse(there), ['b', 'c', 'd', 'e']);
});

// ——— News that broke, and came back ———

const TREE = 'moonforge.p.mine.tree';
const SKY = 'moonforge.sky';
const LOOP = 'moonforge.code.loop';
/** A window as somebody sees it: its projects, drawn anew as the page has them (main.tsx), a part of it, and the names it was told. */
function seen(kept: Shared) {
  const places = new Places(kept);
  const told: string[] = [];
  kept.listen!((key) => {
    told.push(key);
    if (key === 'moonforge.workspaces') places.again();
  });
  return { kept, places, told, tree: new Bench(keptIn(kept, 'mine'), 'empty').tree, projects: () => places.projects.map((one) => one.name) };
}
/** The names of what is in a part, as it is kept in a window. */
const inPart = (kept: Shared, id = 'mine') => treeIn(kept, { id, name: '', begins: 'empty' }).all.filter((one) => one.kind !== 'conversation').map((one) => one.name);

test('a project made while the news of another window was broken is still there after that one makes a project too, and both show both', async () => {
  const place = served();
  const [one, other] = [seen(place.window()), seen(place.window())];
  await quiet();
  place.breaks(0, true);
  other.places.addProject('Theirs');
  await quiet();
  assert.ok(!one.projects().includes('Theirs'), 'it was not told');
  place.breaks(0, false);
  await quiet();
  assert.ok(one.projects().includes('Theirs'), 'it shows it as its news comes back, with nothing pressed');
  one.places.addProject('Mine');
  await quiet();
  for (const { projects } of [one, other, seen(place.window())]) assert.deepEqual(projects().slice(-2), ['Theirs', 'Mine']);
});

test('a part made, and a lesson added to a part, while the news of another window was broken are there after that one makes its own', async () => {
  const place = served();
  const [one, other] = [seen(place.window()), seen(place.window())];
  const project = one.places.project.id;
  await quiet();
  place.breaks(0, true);
  const made = other.places.addPart('Their part', project, false);
  treeIn(other.kept, made).add('lesson', 'In their part', null, { text: 'Words.' });
  const theirs = other.tree.add('lesson', 'Theirs', null, { text: 'Their words.' });
  await quiet();
  place.breaks(0, false);
  await quiet();
  assert.ok(one.tree.get(theirs.id), 'the tree it shows has it');
  one.places.addPart('My part', project, false);
  const mine = one.tree.add('lesson', 'Mine', null, { text: 'My words.' });
  await quiet();
  for (const kept of [one.kept, other.kept, place.window()]) {
    assert.deepEqual(new Places(kept).ownerOf(made.id).parts.slice(-2).map((part) => part.name), ['Their part', 'My part']);
    assert.deepEqual([inPart(kept), inPart(kept, made.id)], [['Theirs', 'Mine'], ['In their part']]);
    assert.deepEqual([mine, theirs].map(({ id }) => keptIn(kept, 'mine').read(`moonforge.code.${id}`)), ['My words.', 'Their words.']);
  }
});

test('all that was missed is there before the first of it is told', async () => {
  const place = served();
  const [one, other] = [place.window(), place.window()];
  place.breaks(0, true);
  other.write('moonforge.a', 'a');
  other.write('moonforge.b', 'b');
  await quiet();
  const had: (string | null)[][] = [];
  one.listen!(() => had.push([one.read('moonforge.a'), one.read('moonforge.b')]));
  place.breaks(0, false);
  await quiet();
  assert.deepEqual(had, Array(2).fill(['a', 'b']));
});

test('what a window had not sent as its news broke is there afterwards, and so is what another wrote under another name', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const how of ['not sent', 'sent, and its answer lost']) {
    const place = served({ [SKY]: 'as it was', [TREE]: '[]', [DONE]: '["c:first:l-old"]', [LOOP]: 'a\nb\nc' });
    const [one, other] = [place.window(), place.window()];
    const told: string[] = [];
    one.listen!((key) => told.push(key));
    const breaks = how === 'not sent' ? place.down : place.loses;
    place.breaks(0, true);
    breaks(true);
    one.write(SKY, 'mine');
    one.write(LOOP, 'A\nb\nc');
    markDone(one, LINES[0]);
    await quiet();
    breaks(false);
    other.write(TREE, '[1]');
    await quiet();
    place.breaks(0, false);
    await quiet();
    t.mock.timers.tick(1000);
    await quiet();
    assert.deepEqual([one.read(SKY), place.kept(SKY)], ['mine', 'mine'], how);
    assert.deepEqual([one.read(TREE), place.kept(TREE)], ['[1]', '[1]'], how);
    assert.deepEqual([one.read(LOOP), place.kept(LOOP)], Array(2).fill('A\nb\nc'), how);
    assert.deepEqual([done(one), sorted(doneIn(place.kept(DONE)!))], Array(2).fill(sorted([LINES[0], 'c:first:l-old'])), how);
    assert.deepEqual(told, [TREE], `${how}: nothing of its own is told it as another's`);
  }
});

test('the words of a lesson changed in both windows while one heard nothing are put together, or one is kept as a draft', async () => {
  for (const [what, mine, theirs, now, drafts] of [
    ['in different places', 'A\nb\nc', 'a\nb\nC', 'A\nb\nC', []],
    ['in the same place', 'mine\nb\nc', 'theirs\nb\nc', 'theirs\nb\nc', ['mine\nb\nc']],
  ] as const)
    for (const when of ['before its news is back', 'just before', 'just after']) {
      const place = served();
      // The windows 1 and 2: the first wrote the words they begin with.
      const [one, other] = await two(place, 'a\nb\nc', 'loop');
      place.breaks(1, true);
      other.write('loop', theirs);
      await quiet();
      if (when !== 'just after') one.write('loop', mine);
      if (when === 'before its news is back') await quiet();
      place.breaks(1, false);
      if (when === 'just after') one.write('loop', mine);
      await quiet();
      assert.deepEqual([one.codeOf('loop'), other.codeOf('loop'), place.kept(LOOP)], Array(3).fill(now), `${what}, ${when}`);
      assert.deepEqual([one.draftsOf('loop'), other.draftsOf('loop')], [drafts, drafts], `${what}, ${when}`);
    }
});

test('a text and a lesson done that a window only missed are there as its news comes back, each told once', async () => {
  const place = served({ [LOOP]: 'a', 'moonforge.code.list': 'a' });
  const [one, other] = [place.window(), place.window()];
  // One of the two texts was looked at before, and one never was.
  assert.equal(one.read(LOOP), 'a');
  place.breaks(0, true);
  for (const key of [LOOP, 'moonforge.code.list']) other.write(key, 'b');
  markDone(other, LINES[0]);
  await quiet();
  const told: string[] = [];
  one.listen!((key) => told.push(key));
  place.breaks(0, false);
  await quiet();
  assert.deepEqual([one.read(LOOP), one.read('moonforge.code.list'), done(one)], ['b', 'b', [LINES[0]]]);
  assert.deepEqual(told.sort(), ['moonforge.code.list', LOOP, DONE]);
});

test('where a newer change is heard before what is read comes, the newer one stands', async () => {
  const place = served({ [SKY]: '0', [LOOP]: '0' });
  const [one, other] = [place.window(), place.window()];
  const told: string[] = [];
  one.listen!((key, value) => told.push(`${key} ${value}`));
  place.breaks(0, true);
  for (const key of [SKY, LOOP]) other.write(key, '1');
  await quiet();
  place.slow('reads', true);
  place.breaks(0, false);
  await quiet();
  for (const key of [SKY, LOOP]) other.write(key, '2');
  await quiet();
  place.slow('reads', false);
  await quiet();
  assert.deepEqual([one.read(SKY), one.read(LOOP)], ['2', '2']);
  assert.deepEqual(told.sort(), [`${LOOP} 2`, `${SKY} 2`]);
});

test('what a window writes itself while all is read again is not put back to what was read', async () => {
  const place = served({ [SKY]: '0', [LOOP]: '0', [DONE]: '["a"]' });
  const one = place.window();
  const told: string[] = [];
  one.listen!((key) => told.push(key));
  place.breaks(0, true);
  place.slow('reads', true);
  place.breaks(0, false);
  await quiet();
  one.write(SKY, 'mine');
  one.write(LOOP, 'mine');
  markDone(one, 'b');
  await quiet();
  assert.equal(place.kept(SKY), 'mine', 'it is sent, and does not wait for what is read');
  place.slow('reads', false);
  await quiet();
  assert.deepEqual([one.read(SKY), one.read(LOOP), done(one), told], ['mine', 'mine', ['a', 'b'], []]);
});

test('what was on its way as the news broke is not put back, and what another wrote after it is there', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const after of [false, true]) {
    const place = served({ [SKY]: '0', [LOOP]: '0' });
    const [one, other] = [place.window(), place.window()];
    place.breaks(0, true);
    place.slow('writes', true);
    one.write(SKY, 'mine');
    one.write(LOOP, 'mine');
    await quiet();
    if (after) for (const key of [SKY, LOOP]) other.write(key, 'theirs');
    await quiet();
    place.breaks(0, false);
    await quiet();
    assert.deepEqual([one.read(SKY), one.read(LOOP)], ['mine', 'mine'], 'while nothing answered what it sent');
    place.slow('writes', false);
    await quiet();
    // The text waits a second to hear of its own write, which was told while nothing was heard.
    t.mock.timers.tick(1000);
    await quiet();
    assert.deepEqual([one.read(SKY), one.read(LOOP), place.kept(SKY), place.kept(LOOP)], Array(4).fill(after ? 'theirs' : 'mine'));
  }
});

test('where all cannot be read as the news comes back nothing is thrown away, and it is read the next time', async () => {
  const place = served({ [SKY]: '0' });
  const [one, other] = [place.window(), place.window()];
  place.breaks(0, true);
  other.write(SKY, '1');
  await quiet();
  place.unread(true);
  place.breaks(0, false);
  one.write('moonforge.mine', 'mine');
  await quiet();
  assert.deepEqual([one.read(SKY), one.read('moonforge.mine'), place.kept('moonforge.mine')], ['0', 'mine', 'mine']);
  place.unread(false);
  place.breaks(0, true);
  place.breaks(0, false);
  await quiet();
  assert.deepEqual([one.read(SKY), one.read('moonforge.mine')], ['1', 'mine']);
});

test('where the news breaks again while all is read, it is read anew, and the older answer is let go', async () => {
  const place = served({ [SKY]: '0' });
  const [one, other] = [place.window(), place.window()];
  const told: string[] = [];
  one.listen!((_, value) => told.push(value));
  for (const value of ['1', '2']) {
    place.breaks(0, true);
    other.write(SKY, value);
    await quiet();
    place.slow('reads', true);
    place.breaks(0, false);
    await quiet();
  }
  place.slow('reads', false);
  await quiet();
  assert.deepEqual([one.read(SKY), told], ['2', ['2']]);
});

test('a window that missed nothing is told nothing and sends nothing as its news comes back, and at rest it asks for nothing', async () => {
  const place = served({ [SKY]: '0', [DONE]: '["a"]', 'moonforge.code.never': 'not looked at' });
  const [one, other] = [seen(place.window()), seen(place.window())];
  for (const [{ places, kept, tree }, name] of [[one, 'mine'], [other, 'theirs']] as const) {
    places.addProject(name);
    kept.write(`moonforge.code.${name}`, name);
    kept.write(LOOP, name);
    markDone(kept, name);
    tree.add('folder', name, null);
    await quiet();
  }
  const [before, told] = [place.asked.length, one.told.length];
  await quiet();
  assert.equal(place.asked.length, before, 'at rest');
  place.breaks(0, true);
  place.breaks(0, false);
  await quiet();
  assert.deepEqual(place.asked.slice(before), ['GET /api/kept']);
  assert.equal(one.told.length, told);
});

test('what is written between the first reading and the news of a window that opens is not missed', async () => {
  const place = served({ [SKY]: '0', [LOOP]: '0' });
  const other = place.window();
  const reads = () => place.asked.filter((one) => one === 'GET /api/kept').length;
  place.slow('reads', true);
  const coming = place.arrives();
  await quiet();
  assert.equal(reads(), 0, 'it is read once the news is there');
  place.breaks(1, false);
  await quiet();
  assert.equal(reads(), 1);
  // Read by now, and on its way: this is told, and is in no answer.
  other.write(SKY, '1');
  other.write(LOOP, '1');
  await quiet();
  place.slow('reads', false);
  const { how, kept } = await coming;
  assert.deepEqual([how, kept!.read(SKY), kept!.read(LOOP)], ['in', '1', '1']);
  await quiet();
  assert.equal(reads(), 1, 'and it is not read twice');
});

test('a window whose news does not open at first opens all the same, and reads again once it does', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const place = served({ [SKY]: '0' });
  const other = place.window();
  const coming = place.arrives();
  await quiet();
  place.breaks(1, true);
  t.mock.timers.tick(1000);
  const { kept } = await coming;
  other.write(SKY, '1');
  await quiet();
  assert.equal(kept!.read(SKY), '0');
  place.breaks(1, false);
  await quiet();
  assert.equal(kept!.read(SKY), '1');
});

test('three windows whose news breaks and whose answers are lost, at any distance from one another, have what is kept in the end, and no lesson done is lost', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  let at = 11;
  const chance = () => (at = (at * 48271) % 2147483647) / 2147483647;
  for (let round = 0; round < 20; round += 1) {
    const place = served({ [SKY]: 'begun', [LOOP]: '0\n-\n1\n-\n2' });
    const windows = [place.window(), place.window(), place.window()];
    const lessons = new Set<string>();
    const last = ['0', '1', '2'];
    for (let n = 0; n < 40; n += 1) {
      const who = Math.floor(chance() * 3);
      const window = windows[who]!;
      place.loses(chance() < 0.2);
      if (chance() < 0.3) place.breaks(who, chance() < 0.5);
      if (chance() < 0.4) window.write(SKY, `${who} ${n}`);
      if (chance() < 0.4) (markDone(window, `${who}-${n}`), lessons.add(`${who}-${n}`));
      // Each window writes on a line of its own.
      if (chance() < 0.4) window.write(LOOP, window.read(LOOP)!.split('\n').with(who * 2, (last[who] = `${who} at ${n}`)).join('\n'));
      for (let wait = Math.floor(chance() * 12); wait > 0; wait -= 1) await tick();
      if (chance() < 0.2) t.mock.timers.tick(1000);
    }
    place.loses(false);
    for (const n of [0, 1, 2]) place.breaks(n, false);
    for (let n = 0; n < 4; n += 1) {
      await quiet();
      t.mock.timers.tick(30_000);
    }
    await quiet();
    assert.deepEqual(windows.map((one) => one.read(SKY)), Array(3).fill(place.kept(SKY)), `round ${round}`);
    assert.deepEqual([place.kept(LOOP), ...windows.map((one) => one.read(LOOP))], Array(4).fill(last.join('\n-\n')), `round ${round}`);
    assert.deepEqual([sorted(doneIn(place.kept(DONE) ?? null)), ...windows.map(done)], Array(4).fill(sorted(lessons)), `round ${round}`);
  }
});

test('so it is today, and is no promise: of the workspaces, or of one tree, changed in both windows before the one hears again, what the one wrote stands whole, and what the other made is gone from it', async () => {
  const place = served();
  const [one, other] = [seen(place.window()), seen(place.window())];
  await quiet();
  place.breaks(0, true);
  for (const [{ places, tree }, name] of [[other, 'Theirs'], [one, 'Mine']] as const) {
    places.addProject(name);
    tree.add('folder', name, null);
    await quiet();
  }
  place.breaks(0, false);
  await quiet();
  for (const { projects, kept } of [one, other]) {
    assert.ok(projects().includes('Mine') && !projects().includes('Theirs'));
    assert.deepEqual(inPart(kept), ['Mine']);
  }
});

test('drafts are kept once each, and what cannot be read among them is left out', () => {
  const said = withDraft(withDraft(withDraft(null, 'a\nb'), 'c'), 'a\nb');
  assert.deepEqual(draftsIn(said), ['a\nb', 'c']);
  assert.deepEqual(draftsIn(`nonsense\n${said}\n5`), ['a\nb', 'c']);
  assert.deepEqual(draftsIn(null), []);
});
