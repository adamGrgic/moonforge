// However many windows are open in one browser, they hold one connection for each kind of news, by the worker they share (decision 0043),
// and each hears all that it would hear by one of its own. The worker's real file runs here, in a browser and against a server that are
// played (standin.ts). What is kept is held to all of its tests both ways, there and in saving.test.ts.

import type { TestContext } from 'node:test';
import { test as once } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Heard } from './link.ts';
import type { Shared } from '../shared.ts';
import { draftsIn } from '../shared.ts';
import { doneIn, DONE, markDone } from '../progress.ts';
import type { Served } from '../standin.ts';
import { PAGES, quiet, served, tick } from '../standin.ts';
import { ANSWERS_WITHIN, FILE, NAME } from './news.ts';

const SKY = 'moonforge.sky';
const LOOP = 'moonforge.code.loop';
/** The clock is the test's own, so that what a window of it still waits for never comes in the next one. */
const test = (name: string, run: (t: TestContext) => unknown) =>
  once(name, async (t) => {
    t.mock.timers.enable({ apis: ['setTimeout'] });
    await run(t);
    await quiet();
  });

/** So many windows of one browser with the chat open in each: what each has, what it was told by the agent, and how often it was told that
 *  it may have missed some. */
interface Open {
  kept: Shared;
  heard: Heard[];
  missed: () => number;
}
function open(place: Served, n: number): Open {
  const kept = place.window();
  const heard: Heard[] = [];
  let missed = 0;
  PAGES[n]!.follow((one) => heard.push(one), () => (missed += 1));
  return { kept, heard, missed: () => missed };
}
const reads = (place: Served) => place.asked.filter((one) => one === 'GET /api/kept').length;
const all = (windows: Open[], key: string) => windows.map(({ kept }) => kept.read(key));

test('seven windows with the chat open hold two connections, and what is changed in one, or done by the agent, is heard in all', async () => {
  const place = served({ [SKY]: '0', [LOOP]: '0' }, 'one worker');
  const windows = [0, 1, 2, 3, 4, 5, 6].map((n) => open(place, n));
  await quiet();
  assert.deepEqual(place.streams().map((one) => one.path).sort(), ['/api/ask/events', '/api/kept/events']);
  windows[0]!.kept.write(SKY, '1');
  windows[6]!.kept.write(LOOP, '1');
  place.tells({ kind: 'asked' });
  await quiet();
  assert.deepEqual([...all(windows, SKY), ...all(windows, LOOP)], Array(14).fill('1'));
  for (const { heard, missed } of windows) assert.deepEqual([heard, missed()], [[{ kind: 'asked' }], 0]);
  assert.equal(place.browser.starts, 1);
});

test('where the window that came first is closed the others go on hearing, and nothing is read again', async () => {
  const place = served({ [SKY]: '0' }, 'one worker');
  const windows = [0, 1, 2].map((n) => open(place, n));
  await quiet();
  const before = reads(place);
  // Its two ways to the worker: a window that is closed says that it goes, and one that crashed says nothing.
  const [kept, chat] = place.browser.ports;
  kept!.postMessage({ gone: true });
  await quiet();
  kept!.isThere = chat!.isThere = false;
  windows[2]!.kept.write(SKY, '1');
  place.tells({ kind: 'asked' });
  await quiet();
  assert.deepEqual(all(windows, SKY), ['0', '1', '1']);
  assert.deepEqual(windows.map(({ heard }) => heard.length), [0, 1, 1]);
  assert.deepEqual([reads(place), place.streams().length, place.browser.starts], [before, 2, 1]);
});

test('a window that comes while another writes has what was written, at whatever moment that was', async () => {
  for (let after = 0; after < 40; after += 1) {
    const place = served({ [SKY]: '0', [LOOP]: '0' }, 'one worker');
    const { kept } = open(place, 0);
    await quiet();
    const coming = place.arrives();
    for (let n = 0; n < after; n += 1) await tick();
    kept.write(SKY, '1');
    kept.write(LOOP, '1');
    const came = await coming;
    await quiet();
    assert.deepEqual([came.kept!.read(SKY), came.kept!.read(LOOP)], ['1', '1'], `after ${after}`);
    assert.equal(place.streams().length, 2, `after ${after}`);
  }
});

for (const [what, breaks, back] of [
  ['the news breaks and comes back', (place: Served) => place.breaks(0, true), (place: Served) => place.breaks(0, false)],
  ['the worker ends', (place: Served) => place.browser.ends(), () => {}],
] as const)
  test(`where ${what} every window has what was written meanwhile, hears on, and reads the chat again`, async () => {
    const place = served({ [SKY]: '0', [LOOP]: '0' }, 'one worker');
    const windows = [0, 1, 2].map((n) => open(place, n));
    await quiet();
    breaks(place);
    place.writes(SKY, '1');
    place.writes(LOOP, '1');
    await tick();
    back(place);
    await quiet();
    assert.deepEqual([...all(windows, SKY), ...all(windows, LOOP)], Array(6).fill('1'));
    assert.deepEqual(windows.map(({ missed }) => missed()), [1, 1, 1]);
    windows[1]!.kept.write(SKY, '2');
    place.tells({ kind: 'asked' });
    await quiet();
    assert.deepEqual(all(windows, SKY), ['2', '2', '2']);
    assert.deepEqual(windows.map(({ heard }) => heard.length), [1, 1, 1]);
    assert.equal(place.streams().length, 2);
  });

test('a worker that ends again and again is let be, and each window holds its own', async () => {
  const place = served({ [SKY]: '0' }, 'one worker');
  const kept = [place.window(), place.window()];
  await quiet();
  for (let n = 0; n < 3; n += 1) {
    place.browser.ends();
    await quiet();
  }
  assert.deepEqual([place.browser.starts, place.streams().length], [3, 2]);
  place.writes(SKY, '1');
  await quiet();
  assert.deepEqual(kept.map((one) => one.read(SKY)), ['1', '1']);
});

test('a stream the browser gave up for good is opened anew by a window that comes, and the others hear again too', async () => {
  const place = served({ [SKY]: '0' }, 'one worker');
  const one = place.window();
  await quiet();
  place.refuses(true);
  place.writes(SKY, '1');
  await quiet();
  assert.deepEqual([one.read(SKY), place.streams().length], ['0', 0]);
  place.refuses(false);
  const other = place.window();
  await quiet();
  assert.deepEqual([one.read(SKY), other.read(SKY), place.streams().length], ['1', '1', 1]);
});

test('where the worker is refused its news before it had any, the window tries for itself', async () => {
  const place = served({ [SKY]: '0' }, 'one worker');
  place.refuses(true);
  const one = place.window();
  // The worker's is refused, and the window's own is not.
  for (let n = 0; n < 200 && !place.browser.starts; n += 1) await tick();
  assert.equal(place.browser.starts, 1);
  place.refuses(false);
  await quiet();
  place.writes(SKY, '1');
  await quiet();
  assert.deepEqual([one.read(SKY), place.streams().length], ['1', 1]);
});

for (const [how, works] of [['is forbidden by the browser', 'forbidden'], ['has no file', 'missing']] as const)
  test(`where the worker ${how} a window holds its own connection at once, as one with no such workers does`, async () => {
    const place = served({ [SKY]: '0' }, 'one worker', works);
    const { kept } = await place.arrives();
    await quiet();
    place.writes(SKY, '1');
    await quiet();
    assert.deepEqual([kept!.read(SKY), place.streams().length, place.browser.starts], ['1', 1, 0]);
  });

test('where the worker never answers a window has its own connection within the second it waits for its news, and misses nothing', async (t) => {
  const place = served({ [SKY]: '0' }, 'one worker', 'silent');
  const coming = place.arrives();
  await quiet();
  assert.equal(place.streams().length, 0);
  t.mock.timers.tick(ANSWERS_WITHIN);
  // Less than a second has gone by, and no more does.
  const { kept } = await coming;
  place.writes(SKY, '1');
  await quiet();
  assert.deepEqual([kept!.read(SKY), place.streams().length], ['1', 1]);
  assert.ok(ANSWERS_WITHIN <= 500);
});

test('a window whose worker answers late goes over to it and lets its own connection go, with nothing missed and nothing of the agent’s told twice', async (t) => {
  for (let after = 0; after < 20; after += 1) {
    const place = served({ [SKY]: '0' }, 'one worker', 'silent');
    const windows = [0, 1].map((n) => open(place, n));
    t.mock.timers.tick(ANSWERS_WITHIN);
    await quiet();
    assert.equal(place.streams().length, 4);
    place.browser.wakes();
    for (let n = 0; n < after; n += 1) await tick();
    place.writes(SKY, '1');
    place.tells({ kind: 'asked' });
    await quiet();
    assert.equal(place.streams().length, 2);
    assert.deepEqual(all(windows, SKY), ['1', '1'], `after ${after}`);
    // What came as it went over may have been missed, which it is told; it is never done twice.
    for (const { heard, missed } of windows) assert.ok(heard.length <= 1 && missed() >= 1, `after ${after}`);
    place.writes(SKY, '2');
    await quiet();
    assert.deepEqual(all(windows, SKY), ['2', '2'], `after ${after}`);
  }
});

test('windows of one browser whose news breaks, whose worker ends and whose answers are lost, at any distance from one another, have what is kept in the end, and lose nothing', async (t) => {
  let at = 5;
  const chance = () => (at = (at * 48271) % 2147483647) / 2147483647;
  for (let round = 0; round < 20; round += 1) {
    const place = served({ [SKY]: 'begun', [LOOP]: '0\n-\n1\n-\n2' }, 'one worker');
    const windows = [place.window(), place.window(), place.window()];
    const lessons = new Set<string>();
    const last = ['0', '1', '2'];
    for (let n = 0; n < 40; n += 1) {
      const who = Math.floor(chance() * 3);
      const window = windows[who]!;
      place.loses(chance() < 0.2);
      if (chance() < 0.2) place.breaks(0, chance() < 0.5);
      if (chance() < 0.05) place.browser.ends();
      if (chance() < 0.4) window.write(SKY, `${who} ${n}`);
      if (chance() < 0.4) (markDone(window, `${who}-${n}`), lessons.add(`${who}-${n}`));
      // Each window writes on a line of its own.
      if (chance() < 0.4) window.write(LOOP, window.read(LOOP)!.split('\n').with(who * 2, (last[who] = `${who} at ${n}`)).join('\n'));
      for (let wait = Math.floor(chance() * 12); wait > 0; wait -= 1) await tick();
      if (chance() < 0.2) t.mock.timers.tick(1000);
    }
    place.loses(false);
    place.breaks(0, false);
    for (let n = 0; n < 4; n += 1) {
      await quiet();
      t.mock.timers.tick(30_000);
    }
    await quiet();
    assert.deepEqual(windows.map((one) => one.read(SKY)), Array(3).fill(place.kept(SKY)), `round ${round}`);
    assert.deepEqual(windows.map((one) => one.read(LOOP)), Array(3).fill(place.kept(LOOP)), `round ${round}`);
    // Where an answer was lost, two texts may not fit together, by whatever way they are heard: the one is then kept as a draft.
    const texts = [place.kept(LOOP)!, ...draftsIn(place.kept('moonforge.draft.loop') ?? null)];
    assert.deepEqual(last.filter((line) => !texts.some((text) => text.split('\n').includes(line))), [], `round ${round}`);
    const done = (said: string | null) => [...doneIn(said)].sort();
    assert.deepEqual([done(place.kept(DONE) ?? null), ...windows.map((one) => done(one.read(DONE)))], Array(4).fill([...lessons].sort()), `round ${round}`);
  }
});

test('a choice a window saved is not put back to an older one where its answer comes before the news of it', async (t) => {
  for (const by of ['its own stream', 'one worker'] as const)
    for (const late of [0, 1000]) {
      const place = served({ [SKY]: '0' }, by);
      const [one, other] = [place.window(), place.window()];
      await quiet();
      place.holds(true);
      other.write(SKY, 'theirs');
      for (let n = 0; n < 4; n += 1) await tick();
      one.write(SKY, 'mine');
      await quiet();
      // The news comes within the second that is waited for it, or after.
      t.mock.timers.tick(late);
      await quiet();
      assert.deepEqual([one.read(SKY), place.kept(SKY)], ['mine', 'mine'], by);
      place.holds(false);
      await quiet();
      assert.deepEqual([one.read(SKY), other.read(SKY)], ['mine', 'mine'], `${by}, ${late}`);
    }
});

test('the build puts the worker where the page asks for it, and its words are those of the way of talking its name has', () => {
  const text = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
  assert.ok(text('../../moonforge').includes(`cp "$here/src/ask/newsworker.js" "$data/app${FILE}"`));
  assert.equal(NAME, 'moonforge.news.1');
  const words = [...text('newsworker.js').matchAll(/postMessage\((\{.*?\})\)|tell\((\{.*?\})\)/g)].map((one) => /is: '(\w+)'/.exec(one[1] ?? one[2]!)![1]);
  assert.deepEqual([...new Set(words)].sort(), ['here', 'lost', 'open', 'said'], 'another word is another way of talking: give the worker another name');
});
