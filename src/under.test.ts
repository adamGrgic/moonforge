import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitsBeside, laidIn, LESSON_LEAST, OUTPUT_LEAST, SETTLES } from './under.ts';

const text = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const rules = [...text('./app.css').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, on, says]) => ({ on: on!.trim(), says: says!.trim() }));
const under = rules.filter(({ on }) => on.includes('[data-under]'));

/** As much of a page as is laid out: whether what it comes to is under it, and the most its lesson may be wide for now. */
function drawn() {
  const [marks, most] = [new Set<string>(), new Map<string, string>()];
  const page = {
    hasAttribute: (name: string) => marks.has(name),
    toggleAttribute: (name: string, on?: boolean) => (on ? marks.add(name) : marks.delete(name), !!on),
    style: { setProperty: (name: string, to: string | null) => void most.set(name, to ?? ''), removeProperty: (name: string) => (most.delete(name), '') },
  };
  return { page, isUnder: () => marks.has('data-under'), most: () => most.get('--mf-lesson-most') ?? null };
}

test('the lesson and what it comes to are side by side from the least the two take, as app.css has them', () => {
  const least = (rule: string, what: RegExp) => Number(rules.filter(({ on }) => on === rule).flatMap(({ says }) => what.exec(says)?.[1] ?? []).at(-1));
  assert.equal(least('.pg-main', /min-width: (\d+)px/), LESSON_LEAST);
  assert.equal(least('.pg-side', /min-width: min\((\d+)px/), OUTPUT_LEAST);
  assert.deepEqual([579, 580].map(fitsBeside), [false, true]);
});

test('a page is laid out for its room as it is first drawn, whatever the window is, and one that is not in front stays as it was', () => {
  for (const [room, is] of [[320, true], [579, true], [580, false], [980, false]] as const) {
    const one = drawn();
    laidIn(one.page, room);
    assert.equal(one.isUnder(), is, `${room}`);
    laidIn(one.page, 0);
    assert.equal(one.isUnder(), is, `${room}, and then behind another tab`);
  }
});

test('as Ask slides in, what the lesson comes to goes under it once the room has settled, and not on the way', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const one = drawn();
  for (const room of [700, 590, 560, 400, 320]) (laidIn(one.page, room), t.mock.timers.tick(16));
  assert.equal(one.isUnder(), false);
  t.mock.timers.tick(SETTLES);
  assert.equal(one.isUnder(), true);
});

test('as Ask slides out, the lesson keeps its width until the two fit side by side, which is at once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const one = drawn();
  laidIn(one.page, 320);
  for (const room of [360, 450, 570]) {
    laidIn(one.page, room);
    t.mock.timers.tick(16);
    assert.deepEqual([one.isUnder(), one.most()], [true, '320px'], `${room}`);
  }
  laidIn(one.page, 580);
  assert.deepEqual([one.isUnder(), one.most()], [false, null]);
  t.mock.timers.tick(SETTLES);
  assert.equal(one.isUnder(), false, 'and nothing left from the way there puts it back');
});

test('a room that grows and is still too small for both gives the lesson all of it once it has settled', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const one = drawn();
  laidIn(one.page, 220);
  laidIn(one.page, 480);
  t.mock.timers.tick(SETTLES);
  assert.deepEqual([one.isUnder(), one.most()], [true, null]);
});

test('under the lesson it has two fifths of the height at most and scrolls by itself, and the lesson has the rest', () => {
  const said = (end: string) => under.find(({ on }) => on.endsWith(end))?.says ?? '';
  assert.match(said('[data-under]'), /flex-direction: column/);
  assert.match(said('> .pg-side'), /max-height: 40%;\s*overflow: auto/);
  assert.match(said('> .pg-main'), /flex: 1 1 0;\s*min-width: 0;\s*min-height: 0/);
});

test('none of it is in force in the page of one column, nor goes by the width of the window', () => {
  assert.ok(under.length > 0);
  for (const { on } of under) assert.match(on, /^:root:not\(\[data-mf-narrow\][,)]/, on);
  assert.doesNotMatch(text('./narrow.css'), /data-under/);
  assert.match(text('./main.tsx'), /class="pg-page" ref=\{byItsRoom\}/);
});

test('no rule hides what a lesson comes to: only a lesson in which nothing runs, which has nothing to show, has no room under it', () => {
  const hides = rules.filter(({ on, says }) => /\.pg-(side|beside|body|part)\b/.test(on) && /display: none|visibility: hidden/.test(says));
  assert.deepEqual(hides.map(({ on }) => on), [':root:not([data-mf-narrow]) .pg-page[data-under] > .pg-side:not(:has(.pg-of))']);
  // The heading that rule goes by is drawn with every piece in focus.
  assert.match(text('./pageview.tsx'), /\{now && \(\s*<div class="pg-of">/);
});
