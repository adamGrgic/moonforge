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
  assert.equal(least('.pg-main', /min-width: min\((\d+)px, 100%\)/), LESSON_LEAST, 'and never more than its room, or it runs under Ask as that slides in, and the page gets a bar');
  assert.equal(least('.pg-side', /min-width: min\((\d+)px/), OUTPUT_LEAST);
  assert.equal(least('.pg-side', /min-width: min\(\d+px, 100% - (\d+)px\)/), LESSON_LEAST, 'the output has what the lesson leaves, until it goes under it');
  // The words of a simulation are measured for a stage of 400 (scripts/simulations.test.mjs), and a stage is 78 narrower than its lesson.
  assert.ok(LESSON_LEAST - 78 >= 400);
  // 759 and 760 are the edge; 600 is a window of 900 with the index open, or of 1280 with Ask open too; 980 is one of 1280 with the index.
  assert.deepEqual([600, 740, 759, 760, 980].map(fitsBeside), [false, false, false, true, true]);
});

test('a page is laid out for its room as it is first drawn, whatever the window is, and one that is not in front stays as it was', () => {
  for (const [room, is] of [[320, true], [600, true], [740, true], [759, true], [760, false], [980, false]] as const) {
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
  for (const room of [860, 750, 720, 400, 320]) (laidIn(one.page, room), t.mock.timers.tick(16));
  assert.equal(one.isUnder(), false);
  t.mock.timers.tick(SETTLES);
  assert.equal(one.isUnder(), true);
});

test('as Ask slides out, the lesson keeps its width until the two fit side by side, which is at once', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const one = drawn();
  laidIn(one.page, 320);
  for (const room of [360, 570, 730, 750]) {
    laidIn(one.page, room);
    t.mock.timers.tick(16);
    assert.deepEqual([one.isUnder(), one.most()], [true, '320px'], `${room}`);
  }
  laidIn(one.page, 760);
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

test('what the lesson comes to can be nothing wide while the page waits, and what is placed in it is cut off with it, so that nothing of it gives the page a bar', () => {
  const side = rules.filter(({ on }) => on === '.pg-side').map(({ says }) => says).join('\n');
  assert.match(side, /flex: 0 1 380px;/, 'it gives up its room');
  assert.match(side, /overflow: hidden;/);
  assert.match(side, /position: relative;/, 'or what is placed by itself in it is held by the page, and not cut off');
  assert.doesNotMatch(side, /padding|border/);
});

test('beside the lesson, what is in the output’s column is as wide as its least and is cut off by the column while that is squeezed, so that its words do not wrap anew nor get a bar', () => {
  const least = rules.filter(({ on, says }) => /\.pg-beside$/.test(on) && /min-width/.test(says));
  assert.deepEqual(least, [{ on: ':root:not([data-mf-narrow]) .pg-page:not([data-under]) .pg-beside', says: `min-width: ${OUTPUT_LEAST}px;` }], 'side by side alone: not under the lesson, nor in the page of one column');
  // It is the column's own child, with nothing between the two that would be squeezed or scroll.
  assert.match(text('./main.tsx'), /<aside class="pg-side"[^>]*>\s*\{\(\(\) => \{\s*const Beside = drawn\.get\('context'\)!;\s*return <Beside \/>;/);
  assert.match(text('./pageview.tsx'), /return \(\s*<div class="pg-beside"/);
});

test('Ask is not laid over the page beside it, and the tabs’ band runs on over Ask from its very edge, with Ask’s one line under it', () => {
  const part = rules.find(({ on }) => on === "[data-page] .mg-part:has(> .mg-group[data-group='ask'])")?.says ?? '';
  assert.match(part, /margin-left: 0;/);
  const ask = rules.find(({ on }) => on === "[data-page] .mg-workbench .mg-group[data-group='ask']")?.says ?? '';
  assert.match(ask, /border-left: 0;/);
  assert.match(ask, /linear-gradient\(var\(--mf-row-tint\), var\(--mf-row-tint\)\) 0 0 \/ 100% calc\(40px/, 'or the band has a gap of 1 px where the page ends');
  assert.equal(ask.match(/var\(--mg-line\), var\(--mg-line\)\) left calc\(40px \* var\(--mg-tall\)\) \/ 1px 100%/g)?.length, 1);
});

test('under the lesson it has two fifths of the height at most and scrolls by itself, and the lesson has the rest', () => {
  const said = (end: string) => under.find(({ on }) => on.endsWith(end))?.says ?? '';
  assert.match(said('[data-under]'), /flex-direction: column/);
  assert.match(said('> .pg-side'), /max-height: 40%;\s*overflow: auto/);
  assert.match(said('> .pg-main'), /flex: 1 1 0;\s*min-width: 0;\s*min-height: 0/);
});

// How it looks is seen in a page alone: here it is what app.css says of the box the kit draws a table of words in.
test('a number or a word in a cell of a lesson’s table is not broken, and a table wider than the lesson scrolls in its own box, on a narrow page too', () => {
  const last = (rule: string, what: RegExp) => rules.filter(({ on }) => on === rule).flatMap(({ says }) => what.exec(says)?.[1] ?? []).at(-1);
  const box = ':is(.nb, .mf-lesson) .mg-prose-table';
  assert.equal(last(`${box} :is(th, td, code)`, /overflow-wrap: ([\w-]+);/), 'break-word');
  assert.equal(last(box, /overflow-x: (\w+);/), 'auto');
  assert.equal(last(box, /max-width: ([^;]+);/), '100%', 'no wider than the lesson, which cuts off what is');
  assert.doesNotMatch(text('./narrow.css'), /mg-prose/);
});

test('none of it is in force in the page of one column, nor goes by the width of the window', () => {
  assert.ok(under.length > 0);
  for (const { on } of under) assert.match(on, /^:root:not\(\[data-mf-narrow\][,)]/, on);
  assert.doesNotMatch(text('./narrow.css'), /data-under/);
  assert.match(text('./main.tsx'), /class="pg-page" ref=\{byItsRoom\}/);
});

test('in the page of one column the lesson is as narrow as the screen: the least it takes beside its output is not in force there', () => {
  const narrow = [...text('./narrow.css').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)];
  const says = narrow.filter(([, on]) => on!.trim() === ':root[data-mf-narrow] .pg-main').map(([, , what]) => what).join();
  assert.match(says, /min-width: 0;/, `or a screen of 390 has a lesson of ${LESSON_LEAST}`);
});

test('no rule hides what a lesson comes to: only a lesson in which nothing runs, which has nothing to show, has no room under it', () => {
  const hides = rules.filter(({ on, says }) => /\.pg-(side|beside|body|part)\b/.test(on) && /display: none|visibility: hidden/.test(says));
  assert.deepEqual(hides.map(({ on }) => on), [':root:not([data-mf-narrow]) .pg-page[data-under] > .pg-side:not(:has(.pg-of))']);
  // The heading that rule goes by is drawn with every piece in focus.
  assert.match(text('./pageview.tsx'), /\{now && \(\s*<div class="pg-of">/);
});
