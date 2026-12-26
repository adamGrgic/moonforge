// Two windows of one part that write the same text, as each way of keeping it has them: through the app's server (ask/link.ts), which
// is played here by what server/src/kept.rs does, and with none, by a browser whose store is seen late from another window.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Bench } from './bench.ts';
import { revisionOf } from './revision.ts';
import type { Shared } from './shared.ts';
import { draftsIn, sharedHere, stepIn, withDraft } from './shared.ts';

const tick = () => new Promise((then) => setImmediate(then));
/** Until all that was sent is answered and told. */
const quiet = async () => {
  for (let n = 0; n < 200; n += 1) await tick();
};

/** A page says who it is by an id its module makes: each window here has a module of its own. */
const PAGES = (await Promise.all([1, 2, 3, 4].map((n) => import(`./ask/link.ts?window=${n}`)))) as (typeof import('./ask/link.ts'))[];

/** Something windows are opened in, and what is kept there. */
interface Around {
  window: () => Shared;
  kept: (key: string) => string | undefined;
}

/** The app's server, as far as what is kept: a write is compared and done in one turn, and told to every page in that order. */
function served(): Around & { down: (is: boolean) => void } {
  const files = new Map<string, string>();
  const streams: { onmessage?: (said: { data: string }) => void; onopen?: () => void; readyState: number }[] = [];
  let down = false;
  class Stream {
    static OPEN = 1;
    readyState = 1;
    constructor() {
      streams.push(this);
    }
  }
  globalThis.EventSource = Stream as unknown as typeof EventSource;
  globalThis.fetch = (async (path: string, { headers, body }: { headers: Record<string, string>; body: string }) => {
    await tick();
    if (down) throw new Error('no answer');
    const key = path.slice('/api/kept/'.length);
    const there = files.get(key);
    const from = headers['x-from'];
    let answer: object = { written: true };
    if (from !== undefined && there !== undefined && revisionOf(there) !== from) answer = { written: false, there };
    else {
      files.set(key, body);
      const data = JSON.stringify({ key, value: body, by: headers['x-page'] });
      for (const one of streams) void tick().then(() => one.onmessage?.({ data }));
    }
    await tick();
    return { ok: true, status: 200, json: async () => answer };
  }) as unknown as typeof fetch;
  return {
    window: () => PAGES[streams.length]!.keptThere(Object.fromEntries(files)),
    kept: (key) => files.get(key),
    down: (is) => {
      down = is;
      if (!is) for (const one of streams) one.onopen?.();
    },
  };
}

/** A browser with no server: its store is written at once in the window that writes, and seen in another only a while later; its
 *  database does one transaction after another. */
function browser(begun: Record<string, string> = {}, room = Infinity): Around {
  const store = new Map(Object.entries(begun));
  const texts = new Map<string, string>();
  const windows: { cache: Map<string, string>; heard?: (key: string, value: string) => void }[] = [];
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
      return sharedHere(kept, stepIn(kept, () => database), (heard) => void (me.heard = heard));
    },
    kept: (key) => store.get(key),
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

test('drafts are kept once each, and what cannot be read among them is left out', () => {
  const said = withDraft(withDraft(withDraft(null, 'a\nb'), 'c'), 'a\nb');
  assert.deepEqual(draftsIn(said), ['a\nb', 'c']);
  assert.deepEqual(draftsIn(`nonsense\n${said}\n5`), ['a\nb', 'c']);
  assert.deepEqual(draftsIn(null), []);
});
