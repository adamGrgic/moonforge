// What the agent does from the chat is done once, however many windows hear it, in one browser or in several (decision 0044). The windows
// here are the app's own places, trees, acts and helper, put together as main.tsx has them, against a server that is played
// (standin.ts). Windows of `one worker` are in one browser; those with streams of their own share neither a worker nor a lock, as two
// browsers do, or a computer and a phone.

import type { TestContext } from 'node:test';
import { test as once } from 'node:test';
import assert from 'node:assert/strict';
import { Bench } from '../bench.ts';
import { changesOn } from '../changing.ts';
import { makesOn } from '../making.ts';
import type { Part } from '../places.ts';
import { keptIn, Places, treeIn } from '../places.ts';
import { actsOn } from '../seen.ts';
import type { By, Served } from '../standin.ts';
import { PAGES, quiet, served } from '../standin.ts';
import { Helper, LEFT_FOR, OTHERS_WAIT, PANEL_WAITS, PANEL_WAITS_ALONE } from './helper.ts';

const test = (name: string, run: (t: TestContext) => unknown) =>
  once(name, async (t) => {
    await run(t);
    await quiet();
  });
/** So long goes by, and all that comes of it is done. */
async function pass(t: TestContext, ms: number): Promise<void> {
  await quiet();
  for (let left = ms; left > 0; left -= 100) {
    t.mock.timers.tick(Math.min(100, left));
    await quiet();
  }
}

interface Open {
  page: string;
  places: Places;
  treeOf: (part: Part) => ReturnType<typeof treeIn>;
  helper: Helper;
  /** Whether the person is in it. */
  inFront: boolean;
  /** What `go` opened in it, what the person was asked in it, and the notices with Undo. */
  went: string[];
  asked: string[];
  notices: string[];
  /** It hears nothing for now, and then all of it; or it is closed, and neither hears nor asks any more. */
  sleeps: () => void;
  wakes: () => void;
  closes: () => void;
}
interface Around {
  place: Served;
  /** The windows whose asking for an act is held back, and those that are closed. */
  held: Map<string, (() => void)[]>;
  closed: Set<string>;
}

/** A server with windows on it, which holds back or loses what one of them asks where a test says so. The clock is the test's own, and is
 *  begun anew with it: what windows of a server before it still wait for never comes. */
function around(t: TestContext, by: By): Around {
  t.mock.timers.reset();
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const place = served({}, by);
  const [held, closed]: [Around['held'], Around['closed']] = [new Map(), new Set()];
  const real = globalThis.fetch;
  globalThis.fetch = (async (path: string, how: { headers: Record<string, string> }) => {
    const page = how.headers['x-page']!;
    if (closed.has(page)) return new Promise(() => {});
    if (path === '/api/ask/act') await (held.has(page) && new Promise<void>((then) => held.get(page)!.push(then)));
    return real(path, how as RequestInit);
  }) as typeof fetch;
  return { place, held, closed };
}

async function open(t: TestContext, { place, closed }: Around, n: number, { by, isPanel = false, free = true }: { by: By; isPanel?: boolean; free?: boolean }): Promise<Open> {
  const kept = place.window();
  const page = PAGES[n]!.PAGE;
  const places = new Places(kept);
  const bench = new Bench(keptIn(kept, places.part.id), places.part.begins);
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  kept.listen!((key) => void (key === 'moonforge.workspaces' && places.again()));
  const one = { page, places, treeOf, inFront: false, went: [], asked: [], notices: [] } as unknown as Open;
  const answers = async (what: string) => (one.asked.push(what), true);
  one.helper = new Helper(
    {
      id: 'moonforge',
      project: () => places.part.id,
      role: '',
      screen: () => `Window ${n}: ${treeOf(places.part).all.map(({ name }) => name).join(', ')}`,
      listen: (changed) => bench.listen(changed),
      inFront: () => one.inFront,
      acts: [
        ...actsOn(bench, { open: () => {}, go: (id) => void one.went.push(id), panels: [] }),
        ...makesOn({ places, treeOf, made: () => bench.tell() }),
        ...changesOn({
          places,
          treeOf,
          bench,
          ask: { sure: ({ title }) => answers(title), change: ({ title }) => answers(title) },
          free: () => free,
          undone: (name) => one.notices.push(`${name} was deleted`),
          renamed: (was, now) => one.notices.push(`${was} is ${now}`),
          made: () => bench.tell(),
          tidy: async () => null,
        }),
      ],
    },
    { page, isPanel },
  );
  one.helper.arrived({ how: 'in', agent: true, kept: null });
  await pass(t, 1000);
  // Its end of the chat's news: its own stream, or its way to the worker.
  const end = by === 'one worker' ? place.browser.ports.at(-1)! : place.streams().filter(({ path }) => path === '/api/ask/events').at(-1)!;
  const hears = end.onmessage as (said: { data: unknown }) => void;
  let waiting: { data: unknown }[] = [];
  one.sleeps = () => void (end.onmessage = (said: { data: unknown }) => void waiting.push(said));
  one.wakes = () => {
    end.onmessage = hears;
    for (const said of waiting.splice(0)) hears(said);
  };
  one.closes = () => {
    closed.add(page);
    end.onmessage = () => {};
    waiting = [];
  };
  return one;
}

const WAYS = ['one worker', 'its own stream'] as const;
const inPart = ({ places, treeOf }: Open) => treeOf(places.part).all.map((one) => one.name);
const parts = ({ places }: Open) => places.project.parts.map((one) => one.name);
const projects = ({ places }: Open) => places.projects.map((one) => one.name);
/** The acts of the card's table. */
const ACTS: [string, (one: Open) => Record<string, unknown>, (one: Open) => string[]][] = [
  ['a copy of a file', () => ({ act: 'copy', id: 'loop' }), inPart],
  ['a part', ({ places }) => ({ act: 'part', name: 'Once', project: places.project.id }), parts],
  ['a lesson', () => ({ act: 'lesson', name: 'Asked once', text: '# Asked once\n\nWords.' }), inPart],
  ['a file', () => ({ act: 'file', name: 'once.py', kind: 'program', text: 'print(1)' }), inPart],
  ['a folder', ({ places }) => ({ act: 'folder', name: 'Once', part: places.part.id }), inPart],
  ['a project', () => ({ act: 'project', name: 'Once' }), projects],
];
const COPY = { act: 'copy', id: 'loop' };
const lastScreen = ({ place }: Around) => place.screens.at(-1)!;
const doneIn = (text: string) => text.match(/^(Done|Not done)/gm) ?? [];

/** The windows open on one server, the one of `shown` asked in last, in which nothing is said yet but the person's words. */
async function several(t: TestContext, by: By, count: number, shown: number, more: { free?: boolean } = {}) {
  const all = around(t, by);
  const windows: Open[] = [];
  for (let n = 0; n < count; n += 1) windows.push(await open(t, all, n, { by, ...more }));
  assert.equal(await windows[shown]!.helper.send('Please do.'), true);
  await pass(t, 500);
  assert.equal(lastScreen(all).page, windows[shown]!.page);
  return { ...all, windows };
}

/** What came of an act, as a window opened afterwards finds it: what is new, and how many texts are kept that were not. */
async function cameOf(t: TestContext, all: Around & { windows: Open[] }, by: By, count: (one: Open) => string[], act: () => Promise<void>) {
  const texts = () => [...new Set(all.place.asked.filter((one) => /^PUT .*\.code\./.test(one)))].filter((one) => all.place.kept(one.slice('PUT /api/kept/'.length)) !== undefined);
  const [before, had] = [count(all.windows[0]!), texts()];
  await act();
  const after = count(await open(t, all, all.windows.length, { by }));
  return { made: after.length - before.length, texts: texts().length - had.length, all: after };
}

for (const [what, given, count] of ACTS)
  test(`${what} the agent asks for once is there once, with no text left over, whichever window was shown last and hears it first`, async (t) => {
    const alone = await several(t, 'its own stream', 1, 0);
    const one = await cameOf(t, alone, 'its own stream', count, async () => {
      alone.place.acts(given(alone.windows[0]!));
      await pass(t, 1000);
    });
    assert.equal(one.made, 1);
    for (const by of WAYS)
      for (const [windows, shown, order] of [[2, 0, [0, 1]], [2, 1, [0, 1]], [2, 0, [1, 0]], [3, 0, [0, 1, 2]], [3, 1, [2, 0, 1]], [3, 2, [0, 1, 2]]] as const)
        for (const apart of [0, OTHERS_WAIT + 1000]) {
          const said = `${by}, ${shown} of ${windows} shown, heard in the order ${order.join(' ')}, ${apart} apart`;
          const all = await several(t, by, windows, shown);
          const came = await cameOf(t, all, by, count, async () => {
            for (const each of all.windows) each.sleeps();
            all.place.acts(given(all.windows[0]!));
            await quiet();
            for (const n of order) {
              all.windows[n]!.wakes();
              await pass(t, apart);
            }
            await pass(t, OTHERS_WAIT + 1000);
            assert.deepEqual(doneIn(lastScreen(all).text), ['Done'], said);
            // The others show it too, by the news of what is kept.
            for (const each of all.windows) assert.equal(count(each).length, count(all.windows[0]!).length, said);
          });
          assert.deepEqual(came, one, said);
        }
  });

for (const by of WAYS) {
  test(`the window shown last does it at once, and the screen the agent reads is that window's for a while, by ${by}`, async (t) => {
    for (const shown of [0, 1]) {
      const all = await several(t, by, 2, shown);
      const other = all.windows[1 - shown]!;
      // The person has gone to the other window while the agent worked.
      other.inFront = true;
      all.place.acts(COPY);
      await pass(t, 500);
      const { page, text } = lastScreen(all);
      assert.deepEqual([page, doneIn(text)], [all.windows[shown]!.page, ['Done']]);
      await pass(t, LEFT_FOR - 1000);
      assert.equal(lastScreen(all).page, page);
      // And then the agent is shown where they are.
      await pass(t, 2000);
      assert.deepEqual([lastScreen(all).page, doneIn(lastScreen(all).text)], [other.page, []]);
    }
  });

  test(`where the window shown last is closed another does it, once, and the next at once, by ${by}`, async (t) => {
    for (const windows of [2, 3]) {
      const all = await several(t, by, windows, 0);
      const came = await cameOf(t, all, by, inPart, async () => {
        all.windows[0]!.closes();
        all.place.acts(COPY);
        await pass(t, OTHERS_WAIT + 1000);
        assert.deepEqual(doneIn(lastScreen(all).text), ['Done']);
      });
      assert.deepEqual([came.made, came.texts], [1, 1]);
      const next = await cameOf(t, all, by, inPart, async () => {
        all.place.acts(COPY);
        await pass(t, 200);
      });
      assert.equal(next.made, 1);
    }
  });

  test(`where the window shown last is slow to hear it, or to ask for it, it is done once, by ${by}`, async (t) => {
    for (const slow of ['to hear', 'to ask'] as const) {
      const all = await several(t, by, 2, 0);
      const [first] = all.windows as [Open, Open];
      const came = await cameOf(t, all, by, inPart, async () => {
        if (slow === 'to hear') first.sleeps();
        else all.held.set(first.page, []);
        all.place.acts(COPY);
        await pass(t, OTHERS_WAIT + 1000);
        assert.equal(lastScreen(all).page, all.windows[1]!.page);
        first.wakes();
        const waited = all.held.get(first.page) ?? [];
        all.held.clear();
        for (const go of waited) go();
        await pass(t, 1000);
        // What it was too late for is not said to the agent, by either.
        assert.deepEqual([lastScreen(all).page, doneIn(lastScreen(all).text)], [all.windows[1]!.page, ['Done']], slow);
      });
      assert.equal(came.made, 1, slow);
    }
  });

  test(`go moves the window shown last alone, by ${by}`, async (t) => {
    for (const shown of [0, 1]) {
      const all = await several(t, by, 2, shown);
      all.place.acts({ act: 'go', id: 'loop' });
      await pass(t, OTHERS_WAIT + 1000);
      assert.deepEqual(all.windows.map(({ went }) => went), shown ? [[], ['loop']] : [['loop'], []]);
    }
  });

  test(`what the person is asked first is put to them in one window, and its notice with Undo is there alone, by ${by}`, async (t) => {
    const all = await several(t, by, 3, 1, { free: false });
    all.place.acts({ act: 'remove', id: 'loop' });
    await pass(t, OTHERS_WAIT + 1000);
    assert.deepEqual(all.windows.map(({ asked, notices }) => [asked.length, notices.length]), [[0, 0], [1, 1], [0, 0]]);
    assert.deepEqual([lastScreen(all).page, doneIn(lastScreen(all).text)], [all.windows[1]!.page, ['Done']]);
  });
}

test('several acts in a row are done in the order they were asked for, also where the window they are for is closed', async (t) => {
  const all = await several(t, 'its own stream', 2, 0);
  all.windows[0]!.closes();
  const names = ['One', 'Two', 'Three'];
  for (const name of names) all.place.acts({ act: 'part', name, project: all.windows[1]!.places.project.id });
  await pass(t, OTHERS_WAIT + 1000);
  assert.deepEqual(parts(all.windows[1]!).slice(-3).map((one) => one.replace(/^\d+ · /, '')), names);
});

test('an act is done once where the answer that gives it is lost on its way', async (t) => {
  const all = await several(t, 'its own stream', 2, 0);
  const came = await cameOf(t, all, 'its own stream', inPart, async () => {
    all.place.loses(true);
    all.place.acts(COPY);
    await pass(t, 500);
    all.place.loses(false);
    await pass(t, OTHERS_WAIT + 2000);
  });
  assert.equal(came.made, 1);
});

test('a window of one panel leaves an act to a whole window, also to one that was not shown last, and does it where there is none', async (t) => {
  const by = 'its own stream';
  const all = around(t, by);
  const [first, other, panel] = [await open(t, all, 0, { by }), await open(t, all, 1, { by }), await open(t, all, 2, { by, isPanel: true })];
  const wents = () => [first, other, panel].map(({ went }) => went.length);
  const go = async (ms: number) => {
    all.place.acts({ act: 'go', id: 'loop' });
    await pass(t, ms);
  };
  await first.helper.send('Please do.');
  // Asked in the panel, the act is still the whole window's.
  await panel.helper.send('Please do.');
  assert.equal(lastScreen(all).page, panel.page);
  await go(200);
  assert.deepEqual(wents(), [1, 0, 0]);
  first.closes();
  await go(PANEL_WAITS + 1000);
  assert.deepEqual(wents(), [1, 1, 0]);
  other.closes();
  await go(PANEL_WAITS + 1000);
  assert.deepEqual(wents(), [1, 1, 1]);
  // It does not wait as long again.
  await go(PANEL_WAITS_ALONE + 200);
  assert.deepEqual(wents(), [1, 1, 2]);
  const back = await open(t, all, 3, { by });
  await go(PANEL_WAITS + 1000);
  assert.deepEqual([...wents(), back.went.length], [1, 1, 2, 1]);
});

test('a window alone does each act at once, also where the server does not say which window is to, and its screen is written as it changes', async (t) => {
  for (const older of [false, true]) {
    const all = around(t, 'its own stream');
    const one = await open(t, all, 0, { by: 'its own stream' });
    assert.equal(all.place.screens.length, 1);
    all.place.acts({ act: 'go', id: 'loop' }, older);
    // By an older server in the same moment.
    if (older) assert.deepEqual(one.went, ['loop']);
    await quiet();
    assert.deepEqual(one.went, ['loop']);
    all.place.acts(COPY, older);
    await pass(t, 400);
    assert.deepEqual(doneIn(lastScreen(all).text), ['Done']);
    const { length } = all.place.screens;
    one.treeOf(one.places.part).copy('loop');
    await pass(t, 400);
    assert.equal(all.place.screens.length, length + 1);
  }
});

test('an agent’s words, and what it says it is at, are shown in every window', async (t) => {
  const all = await several(t, 'one worker', 2, 0);
  all.place.tells({ kind: 'act', in: '', given: { act: 'doing', says: 'drawing the lanes' } });
  await quiet();
  assert.deepEqual(all.windows.map(({ helper }) => helper.steps.map(({ text }) => text)), [['drawing the lanes'], ['drawing the lanes']]);
  all.place.tells({ kind: 'message', in: '', message: { id: 'm', agent: true, name: 'guide', text: 'It is there.', pages: [] } });
  await quiet();
  assert.deepEqual(all.windows.map(({ helper }) => helper.source.messages().map(({ text }) => text)), [['It is there.'], ['It is there.']]);
});
