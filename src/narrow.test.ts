import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { close, groupOf } from '../../moonglass/src/core/dock.ts';
import { narrowed } from '../../moonglass/src/core/narrow.ts';
import { keepsAskSeen, pressed, viewShown } from './narrowed.ts';
import { pageDock, pagePlaces } from './page.ts';

const style = readFileSync(new URL('./narrow.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...style.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, on, says]) => ({ on: on!.trim(), says: says!.trim() }));

test('Ask is the view in front whenever its column is open, whatever was chosen before', () => {
  assert.equal(viewShown('lesson', true), 'ask');
  assert.equal(viewShown('output', true), 'ask');
});

test('with Ask closed the view chosen is shown, and the lesson where Ask was chosen but has gone', () => {
  assert.equal(viewShown('lesson', false), 'lesson');
  assert.equal(viewShown('output', false), 'output');
  assert.equal(viewShown('ask', false), 'lesson');
});

test("the foot's Ask opens Ask's column, or leaves it open; Lesson and Output close it where it is open", () => {
  assert.deepEqual(pressed('ask', false), { chosen: 'ask', ask: 'open' });
  assert.deepEqual(pressed('ask', true), { chosen: 'ask', ask: null });
  assert.deepEqual(pressed('lesson', true), { chosen: 'lesson', ask: 'close' });
  assert.deepEqual(pressed('output', true), { chosen: 'output', ask: 'close' });
  assert.deepEqual(pressed('output', false), { chosen: 'output', ask: null });
});

/** The kit's own app with the page's dock, as wide as asked: what it has no room for is put away as the kit's Workbench says it. */
function phone({ wide = 390, ask = false, narrow = true } = {}) {
  const app = new MoonGlass(pagePlaces());
  for (const id of ['notebook', 'ask']) app.views.add({ id, title: id, body: { kind: 'custom', component: null } });
  const state = { narrow, escaped: false, left: 0 };
  const askOpen = () => !!groupOf(app.dock.root, 'ask');
  const show = keepsAskSeen({
    app,
    inFront: () => state.narrow && askOpen(),
    escaped: () => state.escaped,
    leave: () => ((state.left += 1), app.setDock((was) => close(was, 'ask')), draws()),
  });
  /** What the Workbench does once it has drawn the dock. */
  function draws() {
    const { root } = app.dock;
    const at = narrowed(root, wide, { middle: 360, panel: 200, strip: 34, edge: 8 });
    app.setAway(new Map(root.kind === 'split' && at.away.has(root.id) ? [['ask', root.id]] : []));
  }
  app.setDock(() => (ask ? pagePlaces() : pageDock()));
  draws();
  return {
    app, state, show,
    /** Whether Ask is on the screen: in its drawer where the kit has put it away, in its column else. */
    seen: () => askOpen() && (!app.away.has('ask') || app.shownAway === app.away.get('ask')),
    askOpen,
    resize: (to: number) => ((wide = to), draws()),
  };
}

test('a page opened on a phone with Ask in its dock shows Ask, which is the view the foot names', () => {
  const one = phone({ ask: true });
  assert.ok(one.app.away.has('ask'), 'there is no room for its column at 390');
  assert.equal(viewShown('lesson', one.askOpen()), 'ask');
  assert.ok(one.seen());
});

test('a window made narrow with Ask in its dock shows Ask, also where the kit had put Ask away before', () => {
  const beside = phone({ ask: true, wide: 1400, narrow: false });
  assert.ok(!beside.app.away.has('ask'));
  beside.state.narrow = true;
  beside.resize(390);
  assert.ok(beside.seen());
  const away = phone({ ask: true, narrow: false });
  assert.ok(!away.seen(), 'on a wide page the kit is left to do as it does');
  away.state.narrow = true;
  away.show();
  assert.ok(away.seen());
});

test('a second press on what opened Ask leaves it in front, and Esc in it closes it: at no moment is it in the dock and not seen', () => {
  const one = phone({ ask: true });
  // The kit's drawer asks this on both.
  one.app.showAway(null);
  assert.ok(one.seen());
  assert.equal(one.state.left, 0);
  one.state.escaped = true;
  one.app.showAway(null);
  assert.equal(one.state.left, 1);
  assert.ok(!one.askOpen());
  assert.equal(viewShown('ask', one.askOpen()), 'lesson');
  assert.equal(one.app.away.size, 0, 'and no strip of it is left beside the lesson');
});

test('on a wide page, and where Ask stands in its column, the kit’s drawers are as the kit has them', () => {
  const wide = phone({ ask: true, narrow: false });
  wide.app.showAway(wide.app.away.get('ask')!);
  wide.app.showAway(null);
  assert.equal(wide.app.shownAway, null);
  const column = phone({ ask: true, wide: 700 });
  assert.ok(column.seen());
  assert.equal(column.app.shownAway, null);
});

test('a lesson, a section or a file chosen in the index, and a tab chosen in the row, put the lesson in front', () => {
  const [main, narrow] = ['./main.tsx', './narrow.tsx'].map((file) => readFileSync(new URL(file, import.meta.url), 'utf8')) as [string, string];
  assert.match(main, /onOpen=\{\(part, component\) => \(drawer\(false\), places\.goTo\(part\), reveal\(component\), seeLesson\(\),/);
  assert.match(main, /onSee=\{[^}]*seeLesson\(\)\)\}/);
  assert.match(main, /onSection: \(at\) => seeLesson\(\(\) => toSection\(at\)\)/);
  assert.match(narrow, /closest\(TABS\) && !at\.closest\('\.mg-tab-close'\)\) seeLesson\(\);/);
  assert.deepEqual(pressed('lesson', true), { chosen: 'lesson', ask: 'close' });
  assert.equal(viewShown(pressed('lesson', false).chosen, false), 'lesson', 'from Output as well');
});

test('the band’s row, as wide as a phone, lets presses through to the tabs under it, and what stands in it takes its own', () => {
  const says = (on: string) => rules.filter((rule) => rule.on === on).map((rule) => rule.says).join('\n');
  assert.match(says(':root[data-mf-narrow][data-page] .mf-top'), /flex: 1;[^]*pointer-events: none;/);
  assert.match(says(':root[data-mf-narrow][data-page] .mf-top > *'), /pointer-events: auto;/);
});

// What it does to the page is seen in a browser alone (scripts/phone.mjs): here it is what narrow.css says of the foot's ground.
test("the foot's ground is the panel's in every look, and not wholly opaque, or a white strip lies over the tabs; nor do words shine through it", () => {
  const grounds = rules.filter(({ on }) => /\.mf-foot$/.test(on)).flatMap(({ says }) => [...says.matchAll(/background(?:-color)?: ([^;]+);/g)].map(([, ground]) => ground!));
  assert.equal(grounds.length, 1, 'it is said once');
  const part = Number(/^color-mix\(in srgb, var\(--mg-panel-solid\) ([\d.]+)%, transparent\)$/.exec(grounds[0]!)?.[1] ?? 100);
  assert.ok(part < 100, `it is ${grounds[0]}, which is wholly opaque`);
  assert.ok(part >= 97, `at ${part}% what is under it can be seen`);
});

// The kit's drawer that holds Ask on a phone is as tall as the window, and so lies over the top band (scripts/phone.mjs presses there).
test('the drawer Ask is in draws nothing over the top band and lets its presses through, and Ask takes its own; no other drawer changes, nor a wider window', () => {
  const drawer = rules.filter(({ on }) => /\.mg-(part-over|viewdrawer|fold|split)|data-away/.test(on));
  for (const { on } of drawer) for (const one of on.split(/,\s*(?=:root)/)) assert.match(one, /^:root\[data-mf-narrow\] .*\[data-group='ask'\]/, `${one} is held to a narrow page and to Ask`);
  const says = (on: string) => drawer.filter((rule) => rule.on.split(/,\s*(?=:root)/).includes(on)).map((rule) => rule.says).join('\n');
  const itself = says(":root[data-mf-narrow] .mg-part-over:has([data-group='ask'])");
  assert.match(itself, /background: transparent;/);
  assert.match(itself, /border: 0;/);
  assert.match(itself, /pointer-events: none;/, 'a clear drawer would still take the presses meant for the band');
  assert.match(says(":root[data-mf-narrow] .mg-part-over [data-group='ask']"), /pointer-events: auto;/, 'or Ask could not be written in');
  assert.match(says(":root[data-mf-narrow] .mg-part-over:has([data-group='ask']) > .mg-viewdrawer-edge"), /display: none;/, 'its edge lies over the index’s button');
  assert.match(says(":root[data-mf-narrow] .mg-split:has(> .mg-part-over [data-group='ask']) > .mg-part:has(> [data-away])"), /display: none;/, 'its strip takes room from the tabs');
});
