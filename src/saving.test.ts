// A change that could not be saved is sent again by itself until it is answered, whatever it is of: the text of a file or a lesson, and
// all else, such as a lesson done. The app's server is played here, and the clock is the test's own.

import type { TestContext } from 'node:test';
import { test as once } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MOST_SENT } from './ask/link.ts';
import { Bench } from './bench.ts';
import { NOT_SAVED, savingSaid } from './notices.ts';
import { keptIn } from './places.ts';
import { DONE, markDone } from './progress.ts';
import { revisionOf } from './revision.ts';
import { NotTaken } from './saving.ts';
import type { Shared } from './shared.ts';
import { sharedHere } from './shared.ts';
import type { By, Source } from './standin.ts';
import { Browser } from './standin.ts';

/** How the window hears in the test that runs: each test that goes through the server is run both ways (ask/news.ts). */
let by: By = 'its own stream';
const test = (name: string, run: (t: TestContext) => unknown) => {
  for (const way of ['its own stream', 'a worker'] as const)
    once(`${name} [heard by ${way}]`, async (t) => {
      by = way;
      await run(t);
    });
};

const quiet = async () => {
  for (let n = 0; n < 60; n += 1) await new Promise((then) => setImmediate(then));
};

/** How the server does with a request: it answers; it is away; it does what is asked and its answer is lost; or it will not take it. */
type Does = 'answers' | 'away' | 'loses' | 'refuses';
interface Around {
  kept: Shared;
  files: Map<string, string>;
  /** Every value that was sent, by its name, whatever came of it. */
  sent: [string, string][];
  does: (what: Does) => void;
  /** The stream of what others write opens again. */
  opens: () => void;
  /** Another window writes. */
  other: (key: string, value: string) => void;
  /** So long goes by, and what was sent in it is answered. */
  after: (ms: number) => Promise<void>;
}

let windows = 0;
async function served(t: TestContext, begun: Record<string, string> = {}): Promise<Around> {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const files = new Map(Object.entries(begun));
  const sent: [string, string][] = [];
  let does: Does = 'answers';
  let stream!: Source;
  class Stream implements Source {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSED = 2;
    path: string;
    readyState = 1;
    onopen: Source['onopen'] = null;
    onerror: Source['onerror'] = null;
    onmessage: Source['onmessage'] = null;
    constructor(path: string) {
      this.path = path;
      stream = this;
      if (by === 'a worker') setImmediate(() => this.onopen?.());
    }
    close() {
      this.readyState = 2;
    }
  }
  Object.assign(globalThis, { EventSource: Stream });
  if (by === 'a worker') new Browser(Stream).wear();
  else Reflect.deleteProperty(globalThis, 'SharedWorker');
  const tells = (key: string, value: string, by: string) => stream.readyState === 1 && stream.onmessage?.({ data: JSON.stringify({ key, value, by }) });
  globalThis.fetch = (async (path: string, { method, headers, body }: { method: string; headers: Record<string, string>; body: string }) => {
    if (method === 'GET') {
      const [all, away] = [Object.fromEntries(files), does === 'away'];
      await new Promise((then) => setImmediate(then));
      if (away) throw new TypeError('no answer');
      return { ok: true, status: 200, json: async () => all };
    }
    const [key, now] = [path.slice('/api/kept/'.length), does];
    sent.push([key, body]);
    await new Promise((then) => setImmediate(then));
    if (now === 'away') throw new TypeError('no answer');
    if (now === 'refuses') return { ok: false, status: 400, json: async () => ({ code: 1005, says: 'too much was sent' }) };
    const there = files.get(key);
    const from = headers['x-from'];
    if (from !== undefined && there !== undefined && revisionOf(there) !== from) return { ok: true, status: 200, json: async () => ({ written: false, there }) };
    files.set(key, body);
    if (now === 'loses') throw new TypeError('no answer');
    tells(key, body, headers['x-page']!);
    return { ok: true, status: 200, json: async () => ({ written: true }) };
  }) as unknown as typeof fetch;
  const { keptThere } = (await import(`./ask/link.ts?saving=${(windows += 1)}`)) as typeof import('./ask/link.ts');
  const kept = keptThere(Object.fromEntries(files));
  await quiet();
  return {
    kept,
    files,
    sent,
    does: (what) => {
      does = what;
      const was = stream.readyState;
      stream.readyState = what === 'away' || what === 'loses' ? 0 : 1;
      if (stream.readyState < was) stream.onerror?.();
    },
    opens: () => stream.onopen?.(),
    other: (key, value) => void (files.set(key, value), tells(key, value, 'another')),
    after: async (ms) => {
      t.mock.timers.tick(ms);
      await quiet();
    },
  };
}

const CODE = 'moonforge.code.loop';
/** A text as somebody types it, and a lesson done as the page marks it: each writes its `n`th value, and says what is kept then. */
const BOTH: [string, string, (kept: Shared, n: number) => string][] = [
  ['a text', CODE, (kept, n) => (new Bench(kept).write('loop', `li t0, ${n}`), `li t0, ${n}`)],
  ['a lesson done', DONE, (kept, n) => (markDone(kept, `c:first:l-${n}`), kept.read(DONE)!)],
];

for (const [what, key, write] of BOTH) {
  test(`${what} that was not answered once is there a second later, with nothing more typed or pressed`, async (t) => {
    const { kept, files, does, after } = await served(t);
    does('away');
    const value = write(kept, 1);
    await quiet();
    does('answers');
    await after(999);
    assert.equal(files.get(key), undefined, 'not before its time');
    await after(1);
    assert.equal(files.get(key), value);
  });

  test(`${what} is sent again after longer waits, never more than 30 seconds apart, until it is answered`, async (t) => {
    const { kept, files, sent, does, after } = await served(t);
    does('away');
    const value = write(kept, 1);
    await quiet();
    const tries = () => sent.filter(([one]) => one === key).length;
    // The first and nine more: ten failures in a row.
    for (const wait of [1, 2, 4, 8, 16, 30, 30, 30, 30]) {
      const before = tries();
      await after(wait * 1000 - 1);
      assert.equal(tries(), before, `not yet after a little less than ${wait} s`);
      await after(1);
      assert.equal(tries(), before + 1, `after ${wait} s`);
    }
    assert.equal(tries(), 10);
    does('answers');
    await after(30_000);
    assert.equal(files.get(key), value);
    await after(120_000);
    assert.equal(tries(), 11, 'and once it is answered it is not sent again');
  });

  test(`${what} is sent at once when the stream opens again`, async (t) => {
    const { kept, files, does, opens, after } = await served(t);
    does('away');
    const value = write(kept, 1);
    await after(1000);
    await after(2000);
    does('answers');
    opens();
    await quiet();
    assert.equal(files.get(key), value);
  });

  test(`of ${what} written twice while the server was away the newest alone arrives`, async (t) => {
    const { kept, files, sent, does, after } = await served(t);
    does('away');
    write(kept, 1);
    await quiet();
    const value = write(kept, 2);
    await quiet();
    does('answers');
    const before = sent.length;
    await after(1000);
    assert.equal(files.get(key), value);
    assert.deepEqual(sent.slice(before).filter(([one]) => one === key), [[key, value]]);
  });

  test(`${what} written while an older one is on its way is what stands in the end, also where the answers to both were lost`, async (t) => {
    const { kept, files, does, after } = await served(t);
    does('loses');
    write(kept, 1);
    await quiet();
    does('away');
    const value = write(kept, 2);
    await quiet();
    does('answers');
    await after(1000);
    assert.equal(files.get(key), value);
    assert.equal(kept.read(key), value);
    assert.deepEqual(new Bench(kept).draftsOf('loop'), [], 'the older one is this window’s own, and no other’s');
  });

  test(`${what} that is refused is not sent again as it is, and what is written after it is`, async (t) => {
    const { kept, files, sent, does, opens, after } = await served(t);
    does('refuses');
    write(kept, 1);
    await quiet();
    const tries = () => sent.filter(([one]) => one === key).length;
    assert.equal(tries(), 1);
    await after(600_000);
    opens();
    await quiet();
    assert.equal(tries(), 1);
    does('answers');
    const value = write(kept, 2);
    await quiet();
    assert.equal(files.get(key), value);
  });
}

test('a text put back as it was, after a change whose answer was lost, is put back where it is kept too', async (t) => {
  const { kept, files, does, after } = await served(t, { [CODE]: 'as it was' });
  const bench = new Bench(kept);
  does('loses');
  bench.write('loop', 'changed');
  await quiet();
  does('away');
  bench.write('loop', 'as it was');
  await quiet();
  does('answers');
  await after(1000);
  assert.equal(files.get(CODE), 'as it was');
});

test('a tree changed in a part is sent again as all else is', async (t) => {
  const { kept, files, does, after } = await served(t);
  const { tree } = new Bench(keptIn(kept, 'mine'), 'empty');
  await quiet();
  does('away');
  tree.add('folder', 'Notes', null);
  await quiet();
  does('answers');
  await after(1000);
  assert.match(files.get('moonforge.p.mine.tree') ?? '', /"Notes"/);
});

/** The lines the page shows, as the kit's notices hold them. */
function lines(kept: Shared, nameOf: (key: string) => string | null = () => null) {
  const shown = new Map<number, string>();
  let last = 0;
  let added = 0;
  savingSaid({ add: (text) => (shown.set((last += 1), text), (added += 1), last), dismiss: (id) => shown.delete(id) }, kept.saving!, nameOf);
  return { now: () => [...shown.values()], added: () => added };
}

for (const [what, , write] of BOTH) {
  test(`where ${what} has not been saved for five seconds one line says so, and it goes once all is saved`, async (t) => {
    const { kept, does, after } = await served(t);
    const { now, added } = lines(kept);
    does('away');
    write(kept, 1);
    await quiet();
    await after(4999);
    assert.deepEqual(now(), []);
    await after(1);
    assert.deepEqual(now(), [NOT_SAVED]);
    // More of it, and something else, while the server is away: it is one line still.
    write(kept, 2);
    kept.write('moonforge.sky', 'night');
    await after(20_000);
    assert.deepEqual(now(), [NOT_SAVED]);
    does('answers');
    await after(30_000);
    assert.deepEqual([now(), added()], [[], 1]);
  });

  test(`where ${what} is refused it is said once, with why, and that goes once something else there is saved`, async (t) => {
    const { kept, does, after } = await served(t);
    const { now, added } = lines(kept, (key) => (key === CODE ? 'loop.s' : null));
    does('refuses');
    write(kept, 1);
    await quiet();
    const said = `Your last change${what === 'a text' ? ' to loop.s' : ''} could not be saved. The app’s server refused it: too much was sent.`;
    const own = () => now().filter((one) => one.startsWith(said));
    assert.equal(own().length, 1);
    write(kept, 2);
    await after(60_000);
    assert.equal(own().length, 1, 'written again and refused again, it is not said again');
    assert.ok(!now().includes(NOT_SAVED), 'nor is it said to be tried again, which it is not');
    does('answers');
    write(kept, 3);
    await quiet();
    assert.deepEqual(own(), []);
    assert.ok(added() >= 1);
  });
}

test('somebody who types on for long, each change saved in its turn, is told nothing', async (t) => {
  const { kept, after } = await served(t);
  const { added } = lines(kept);
  for (let n = 0; n < 40; n += 1) {
    kept.write(CODE, `li t0, ${n}`);
    kept.write(DONE, JSON.stringify([`c:first:l-${n}`]));
    await after(500);
  }
  assert.equal(added(), 0);
});

test('what is longer than the server takes is not sent at all, by the number the server has', async (t) => {
  const { kept, sent } = await served(t);
  const { now } = lines(kept);
  kept.write(CODE, 'é'.repeat(MOST_SENT / 2 + 1));
  await quiet();
  assert.equal(sent.length, 0);
  assert.match(now()[0]!, /longer than 4 MB/);
  kept.write(CODE, 'é'.repeat(MOST_SENT / 2));
  await quiet();
  assert.deepEqual([sent.length, now()], [1, []]);
  assert.match(readFileSync(new URL('../server/src/http.rs', import.meta.url), 'utf8'), /const MOST_BODY: usize = 4 \* 1024 \* 1024;/);
  assert.equal(MOST_SENT, 4 * 1024 * 1024);
});

test('what another window wrote is written over by what waits here, and taken up where nothing does, as before', async (t) => {
  const { kept, files, does, other, after } = await served(t);
  const SKY = 'moonforge.sky';
  other(SKY, 'theirs');
  await quiet();
  assert.equal(kept.read(SKY), 'theirs');
  does('away');
  kept.write(SKY, 'mine');
  await quiet();
  does('answers');
  other(SKY, 'theirs again');
  assert.equal(kept.read(SKY), 'mine');
  await after(1000);
  assert.deepEqual([kept.read(SKY), files.get(SKY)], ['mine', 'mine']);
  // While this one is on its way, whichever the server wrote last is what both have in the end.
  kept.write(SKY, 'mine too');
  await Promise.resolve();
  other(SKY, 'before it');
  await quiet();
  assert.deepEqual([kept.read(SKY), files.get(SKY)], ['mine too', 'mine too']);
});

test('what the server refused of a window is not written over by what is read as its news comes back', async (t) => {
  const SKY = 'moonforge.sky';
  const { kept, files, does, opens } = await served(t, { [SKY]: 'as it was', [CODE]: 'as it was' });
  // Of the text one change was written, and the answer to it lost, before the next was refused.
  does('loses');
  kept.write(CODE, 'mine');
  await quiet();
  does('refuses');
  kept.write(SKY, 'mine');
  kept.write(CODE, 'mine too');
  await quiet();
  const told: string[] = [];
  kept.listen!((key) => told.push(key));
  opens();
  await quiet();
  assert.equal(files.get(CODE), 'mine');
  assert.deepEqual([kept.read(SKY), kept.read(CODE), new Bench(kept).draftsOf('loop'), told], ['mine', 'mine too', [], []]);
  // What is written after it is sent as ever.
  does('answers');
  kept.write(SKY, 'mine again');
  kept.write(CODE, 'mine again');
  await quiet();
  assert.deepEqual([files.get(SKY), files.get(CODE), new Bench(kept).draftsOf('loop')], ['mine again', 'mine again', []]);
});

once('with no server a text that could not be written is tried again too, and one there is no room for is said', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const held = new Map<string, string>();
  let wrong: Error | null = new Error('It could not be written.');
  const put = async (key: string, text: string) => {
    if (wrong) throw wrong;
    held.set(key, text);
    return null;
  };
  const kept = sharedHere({ read: (key) => held.get(key) ?? null, write: () => {}, lasting: true }, { put, look: async () => null }, () => {});
  held.set(CODE, 'as it was');
  const { now } = lines(kept);
  kept.write(CODE, 'mine');
  await quiet();
  wrong = null;
  t.mock.timers.tick(1000);
  await quiet();
  assert.equal(held.get(CODE), 'mine');
  wrong = new NotTaken('This browser has no room left to keep it.');
  kept.write(CODE, 'more');
  await quiet();
  assert.match(now()[0]!, /no room left/);
});
