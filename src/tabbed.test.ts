import { test } from 'node:test';
import assert from 'node:assert/strict';
import { added, arriving, closed, holds, keptTabs, left, NONE, opened, pageTabsOf, shownLessons, started, TABBED, tabsIn, tabsKept, tabsSaid, titleOf, WAS } from './tabbed.ts';
import type { Tabs } from './tabbed.ts';

const one = { part: 'p1', lesson: 'l1', name: 'Loops' };
const two = { part: 'p1', lesson: 'l2', name: 'Jumps' };
const kept = (all: Record<string, string>) => (key: string) => all[key] ?? null;

test('the tabs are kept as one record and read back as they were written', () => {
  const tabs: Tabs = { blanks: ['blank-1'], held: { notebook: { ...one, scroll: 40, cell: 2 }, 'blank-1': { ...two, scroll: 0, cell: null } } };
  assert.deepEqual(tabsIn(tabsSaid(tabs)), tabs);
  assert.deepEqual(tabsIn(null), NONE);
  assert.deepEqual(tabsIn('not json'), NONE);
  assert.deepEqual(tabsIn('[1,2]'), NONE);
  assert.deepEqual(tabsIn('{"blanks":["blank-2","ask",3],"held":{"ask":{"part":"p","lesson":"l"},"blank-2":{"part":"p"}}}'), { blanks: ['blank-2'], held: {} }, 'what is not whole is left out');
});

test('the two records of before are carried into the one once, and not read again after', () => {
  const before = { [WAS.held]: JSON.stringify({ notebook: { ...one, scroll: 120, cell: 1 }, 'blank-3': { ...two, scroll: 5, cell: null } }), [WAS.blanks]: '["blank-3"]' };
  const first = tabsKept(kept(before));
  assert.equal(first.carried, true, 'it is to be written in its new place');
  assert.deepEqual(first.tabs, { blanks: ['blank-3'], held: { notebook: { ...one, scroll: 120, cell: 1 }, 'blank-3': { ...two, scroll: 5, cell: null } } });
  const after = tabsKept(kept({ ...before, [TABBED]: tabsSaid({ blanks: [], held: {} }) }));
  assert.deepEqual(after, { tabs: NONE, carried: false }, 'once the one record is there, the old ones are not read');
  assert.deepEqual(tabsKept(kept({})), { tabs: NONE, carried: false }, 'nothing of before, nothing carried');
});

test('as the page starts, the tabs of before are carried into the one record and written there, once', () => {
  const all = new Map<string, string>([[WAS.blanks, '["blank-2"]'], [WAS.held, JSON.stringify({ 'blank-2': { ...one, scroll: 7, cell: null } })]]);
  const kept = { read: (key: string) => all.get(key) ?? null, write: (key: string, value: string) => void all.set(key, value) };
  const tabs = keptTabs(kept);
  assert.deepEqual(tabs, { blanks: ['blank-2'], held: { 'blank-2': { ...one, scroll: 7, cell: null } } });
  assert.deepEqual(tabsIn(all.get(TABBED) ?? null), tabs, 'written in its new place');
  all.set(WAS.blanks, '["blank-2","blank-3"]');
  assert.deepEqual(keptTabs(kept), tabs, 'and not carried again from what is under the old names');
});

test('a lesson opened in a tab is that tab’s, from its top, and the tab is titled by it', () => {
  const { tabs, goTo } = opened(NONE, 'notebook', one);
  assert.equal(goTo, null);
  assert.deepEqual(tabs.held.notebook, { ...one, scroll: 0, cell: null });
  assert.equal(titleOf(tabs, 'notebook', 'whatever is open'), 'Loops');
  assert.equal(holds(tabs, 'notebook', one), true);
  assert.equal(holds(tabs, 'notebook', two), false);
  // Another lesson opened in the same tab takes its place there.
  const next = opened(tabs, 'notebook', two).tabs;
  assert.deepEqual(next.held.notebook, { ...two, scroll: 0, cell: null });
});

test('a lesson open in another tab is gone to, and the tab in front keeps its own', () => {
  const tabs = opened(opened(NONE, 'notebook', one).tabs, 'blank-1', two).tabs;
  const { tabs: after, goTo } = opened(tabs, 'blank-1', one);
  assert.equal(goTo, 'notebook');
  assert.equal(after, tabs, 'nothing changes of the tabs');
  assert.deepEqual(after.held['blank-1'], { ...two, scroll: 0, cell: null });
});

test('a tab that holds the lesson opened again is only retitled where the lesson’s name changed', () => {
  const tabs = opened(NONE, 'notebook', one).tabs;
  assert.equal(opened(tabs, 'notebook', one).tabs, tabs, 'the same name changes nothing');
  assert.equal(opened(tabs, 'notebook', { ...one, name: 'Loops, again' }).tabs.held.notebook?.name, 'Loops, again');
});

test('where a tab was left is kept while it shows its own lesson, and not once it shows another', () => {
  const tabs = opened(NONE, 'notebook', one).tabs;
  const kept = left(tabs, 'notebook', one, { scroll: 300, cell: 4 });
  assert.deepEqual([kept.held.notebook?.scroll, kept.held.notebook?.cell], [300, 4]);
  assert.equal(left(kept, 'notebook', one, { scroll: 300, cell: 4 }), kept, 'the same place changes nothing');
  assert.equal(left(kept, 'notebook', one, { scroll: null, cell: 1 }).held.notebook?.scroll, 300, 'a page not drawn keeps where it was');
  assert.equal(left(kept, 'notebook', two, { scroll: 0, cell: null }), kept, 'a tab showing another lesson for a moment is not where it was left');
  assert.equal(left(kept, 'blank-1', one, { scroll: 9, cell: null }), kept, 'a blank tab has nowhere to keep');
});

test('a tab come to the front opens its lesson where another is open, and is put back where it was left', () => {
  const tabs = left(opened(NONE, 'notebook', one).tabs, 'notebook', one, { scroll: 220, cell: 3 });
  assert.deepEqual(arriving(tabs, 'notebook', two), { open: { part: 'p1', lesson: 'l1' }, level: 'project', back: { scroll: 220, cell: 3 } });
  assert.deepEqual(arriving(tabs, 'notebook', one), { open: null, level: 'project', back: { scroll: 220, cell: 3 } }, 'its own lesson open already, nothing is opened');
  assert.deepEqual(arriving(tabs, 'blank-1', one), { open: null, level: 'all', back: null }, 'a blank tab shows the index at its top level');
});

test('a blank tab is added after every one there is, and a tab closed holds nothing after', () => {
  const first = added(NONE, ['notebook', 'ask']);
  assert.equal(first.id, 'blank-1');
  const second = added(first.tabs, ['notebook', 'blank-1', 'blank-4']);
  assert.equal(second.id, 'blank-5', 'after every one shown too');
  assert.deepEqual(second.tabs.blanks, ['blank-1', 'blank-5']);
  const filled = opened(second.tabs, 'blank-5', two).tabs;
  const gone = closed(filled, 'blank-5');
  assert.deepEqual(gone, { blanks: ['blank-1'], held: {} });
  assert.equal(closed(gone, 'picture'), gone, 'a tab that is not the page’s changes nothing');
});

test('as the page starts, what tabs no longer there held is let go, and the first tab holds what is open where it holds nothing', () => {
  const tabs: Tabs = { blanks: ['blank-1', 'blank-2'], held: { 'blank-2': { ...two, scroll: 0, cell: null }, 'blank-9': { ...one, scroll: 0, cell: null } } };
  const now = started(tabs, ['notebook', 'blank-2', 'ask'], one);
  assert.deepEqual(Object.keys(now.held).sort(), ['blank-2', 'notebook']);
  assert.deepEqual(now.held.notebook, { ...one, scroll: 0, cell: null });
  const same = started(now, ['notebook', 'blank-2'], two);
  assert.equal(same, now, 'nothing to change, the same tabs');
  assert.deepEqual(started(NONE, ['picture'], one), NONE, 'with no first tab shown, it is given nothing');
});

test('the page’s tabs are the first and the blank ones, in their order; each shows the lesson it holds, but the one in front only while that is what is seen there', () => {
  assert.deepEqual(pageTabsOf(['picture', 'notebook', 'blank-2', 'ask', 'blank-1']), ['notebook', 'blank-2', 'blank-1']);
  const tabs = opened(opened(NONE, 'notebook', one).tabs, 'blank-1', two).tabs;
  const [l1, l2] = [{ part: 'p1', lesson: 'l1' }, { part: 'p1', lesson: 'l2' }];
  assert.deepEqual(shownLessons(tabs, 'blank-1', two), [l1, l2]);
  assert.deepEqual(shownLessons(tabs, 'blank-1', null), [l1], 'with something else in front, its tab does not show its lesson');
  assert.deepEqual(shownLessons(tabs, 'blank-2', null), [l1, l2], 'a tab with nothing in it takes none from the others');
});
