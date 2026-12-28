// The page's tabs at work, with a real bench, real places and a real dock, and nothing drawn: what main.tsx, opening.ts and
// placecommands.ts do as a place is gone to is done here by `page`, and the last test reads that they do it so.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Dock } from '../../moonglass/src/core/dock.ts';
import { activate, close as closeIn, groupOf } from '../../moonglass/src/core/dock.ts';
import { Bench } from './bench.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { isPageTab, openOnPage, pageDock, pagesOf, sectionOf } from './page.ts';
import { keptIn, Places, shipped, treeIn, type Workspace } from './places.ts';
import { lineOf } from './dropping.ts';
import { isProgress, markDone } from './progress.ts';
import { aloneIn, indexNodes, openedIn, progressOf } from './projectlines.ts';
import { seenPages, sightOf } from './seen.ts';
import type { Shared } from './shared.ts';
import { added, closed, NONE, TABBED, type Tabs, tabsIn } from './tabbed.ts';
import { tabbingOn } from './tabbing.ts';
import type { Tree } from './tree.ts';

/** What the page is headed by where nothing is open. */
const NOTHING = 'Nothing here yet';

/** The page with two workspaces of two lessons each, Factory and Road, and one with nothing in it; Factory's first lesson is open. */
function page() {
  const held = new Map<string, string>();
  const told = new Set<(key: string, value: string) => void>();
  const kept: Shared = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true, listen: (one) => (told.add(one), () => void told.delete(one)) };
  const places = new Places(kept);
  const lesson = (space: Workspace, title: string) => treeIn(kept, space.projects[0]!.parts[0]!).addLesson({ title, text: `# ${title}`, files: [{ kind: 'assembly', text: 'li t0, 1' }] }).id;
  const [factory, road, empty] = ['Factory', 'Road', 'Empty'].map((name) => places.addWorkspace(name, false)) as [Workspace, Workspace, Workspace];
  const ids = { orders: lesson(factory, 'Read one order'), check: lesson(factory, 'Check an order'), costs: lesson(road, 'What things cost'), chips: lesson(road, 'What a chip is') };
  const enter = () => bench.enter(keptIn(kept, places.part.id), places.part.begins, shipped(places.part));
  places.goWorkspace(factory.id);
  const begun = () => new Bench(keptIn(kept, places.part.id), places.part.begins, { ships: shipped(places.part) });
  let bench = begun();
  bench.open(ids.orders);

  let dock: Dock = pageDock();
  const heard = new Set<() => void>();
  const app = {
    get dock() {
      return dock;
    },
    setDock: (next: Dock | ((was: Dock) => Dock)) => {
      dock = typeof next === 'function' ? next(dock) : next;
      heard.forEach((one) => one());
    },
    listen: (one: () => void) => (heard.add(one), () => void heard.delete(one)),
  } as unknown as Parameters<typeof tabbingOn>[0]['app'];
  /** Where each tab's page is scrolled to: what the window would say of it. */
  const scrolled: Record<string, number> = {};
  let level: 'all' | 'project' = 'project';
  const titles: Record<string, string> = {};
  const reveal = (id: string) => {
    bench.open(id);
    if (!tabs.front()) tabs.show();
  };
  const make = (kept0: Tabs) => tabbingOn({ app, bench, places, kept, tabs: kept0, paged: () => true, reveal, level: () => level, toLevel: (to) => void (level = to), titled: (tab, name) => void (titles[tab] = name), standing: (tab) => ({ scroll: scrolled[tab] ?? 0, cell: null }) });
  let tabs = make(NONE);
  let open = places.part.id;
  places.listen(() => {
    if (places.part.id !== open) {
      open = places.part.id;
      enter();
      tabs.show();
    }
    bench.tell();
  });
  tabs.start();
  const front = () => pagesOf(app.dock)!.active;
  return {
    ids,
    kept,
    places,
    titles,
    spaces: { factory, road, empty },
    tabs: () => tabs,
    front,
    /** A tab pressed in the strip, or a widget opened. */
    press: (view: string) => app.setDock((was) => activate(groupOf(was.root, view) ? was : openOnPage(was, view), view)),
    /** A tab more, by its +. */
    add: () => {
      const { tabs: next, id } = added(tabs.now(), pagesOf(app.dock)!.tabs);
      tabs.keep(next);
      app.setDock((was) => activate(openOnPage(was, id), id));
      return id;
    },
    /** A tab closed by its ×, as opening.ts does it. */
    close: (tab: string) => {
      app.setDock((was) => closeIn(was, tab));
      tabs.keep(closed(tabs.now(), tab));
    },
    choose: (space: Workspace) => tabs.returning(() => places.goWorkspace(space.id)),
    reveal,
    /** A lesson pressed in the tree, in whichever workspace it is. */
    pressed: (space: Workspace, id: string) => {
      places.goTo(space.projects[0]!.parts[0]!.id);
      reveal(id);
    },
    /** The page loaded again: a bench and tabs of its own, from what was kept, in the layout there was. */
    reload: () => {
      heard.clear();
      told.clear();
      bench = begun();
      tabs = make(tabsIn(kept.read(TABBED)));
      tabs.start();
    },
    level: () => level,
    /** Something done in another window: what it wrote is heard here, by the bench and as main.tsx hears it. */
    elsewhere: (does: (its: { kept: Shared; places: Places; tree: (part: string) => Tree }) => void) => {
      const news: [string, string][] = [];
      const its: Shared = { ...kept, write: (key, value) => (held.set(key, value), void news.push([key, value])), listen: () => () => {} };
      const there = new Places(its);
      does({ kept: its, places: there, tree: (part) => treeIn(its, there.partOf(part)!) });
      for (const [key, value] of news) {
        for (const one of [...told]) one(key, value);
        const tree = /^moonforge\.(?:p\.([a-z0-9]+)\.)?tree$/.exec(key);
        if (key === 'moonforge.workspaces') places.again();
        else if ((tree && tree[1] !== places.part.id) || isProgress(key)) bench.tell();
      }
    },
    /** What the part that is open keeps under a name, gone, as where it was never kept. */
    forget: (key: string) => keptIn({ ...kept, write: (whole) => void held.delete(whole) }, places.part.id).write(key, ''),
    scroll: (tab: string, to: number) => ((scrolled[tab] = to), tabs.leaving()),
    /** What is shown: the workspace, the lesson open, and the view in front. */
    shown: () => [places.workspace.name, bench.lesson && bench.tree.titleOf(bench.lesson), front()],
    strip: () => pagesOf(app.dock)!.tabs.map((tab) => tabs.now().held[tab]?.name ?? tab),
    /** What each tab is titled: one of the page by what it shows, the Program panel by its file. */
    titled: () => pagesOf(app.dock)!.tabs.map((tab) => (isPageTab(tab) ? titles[tab] : tab === 'program' ? bench.source?.name : tab)),
    bench: () => bench,
    dock: () => dock,
    /** Something put in the part that is open, at its top, and opened as the page does: a program in the tab in front, a simulation or a
     *  kept output in a panel of its own. */
    puts: (kind: 'program' | 'simulation' | 'artifact') => {
      const made = kind === 'artifact' ? bench.tree.keep(bench.code!, 'chart', 'Counting down', '{}') : bench.tree.add(kind, kind, null, { text: 'x' });
      bench.open(made.id);
      if (kind !== 'program') app.setDock((was) => activate(openOnPage(was, kind === 'simulation' ? 'made' : 'artifacts'), kind === 'simulation' ? 'made' : 'artifacts'));
      return made;
    },
    /** The lines of the index marked "You are here", but for the cells of a lesson: those are counted at the end. */
    here: () => {
      const opened = openedIn(places, bench);
      const progress = progressOf(new Set(), opened.lesson, 0, tabs.shown());
      const nodes = indexNodes(places, (part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part)), { opened, progress, level: 'project', open: () => false, right: () => new Set() });
      const all = (some: readonly OutlineNode[]): OutlineNode[] => some.flatMap((one) => [one, ...all(one.children ?? [])]);
      const marked = all(nodes).filter((one) => one.note === 'You are here');
      const cells = marked.filter((one) => sectionOf(one.id) !== null);
      return [...marked.filter((one) => !cells.includes(one)).map((one) => one.name), cells.length];
    },
  };
}
const turn = () => new Promise<void>((done) => queueMicrotask(done));

test('with the hall in front, a workspace chosen is the workspace shown, the first time, with its own lesson', () => {
  const { press, choose, shown, spaces, titles, strip } = page();
  press('hall');
  choose(spaces.road);
  assert.deepEqual(shown(), ['Road', 'What things cost', 'notebook']);
  assert.equal(titles.notebook, 'What things cost');
  assert.deepEqual(strip(), ['What things cost', 'hall'], 'and the hall is still a tab');
  // From the hall opened in this workspace, the other one is gone to in the same way.
  press('hall');
  choose(spaces.factory);
  assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook']);
});

test('a workspace chosen from a lesson’s tab, or from a page that is no lesson, is the workspace shown', () => {
  for (const from of ['notebook', 'markdown', 'made']) {
    const { press, choose, shown, spaces } = page();
    press(from);
    choose(spaces.road);
    assert.deepEqual(shown(), ['Road', 'What things cost', 'notebook'], from);
    press(from);
    choose(spaces.factory);
    assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook'], from);
  }
});

test('from the hall, a lesson of its own workspace that is opened is the one shown, and not the one its tab had', () => {
  const { press, reveal, shown, ids } = page();
  press('hall');
  reveal(ids.check);
  assert.deepEqual(shown(), ['Factory', 'Check an order', 'notebook']);
});

test('a lesson’s tab pressed with the hall in front still shows that tab’s own lesson', () => {
  const { press, add, reveal, shown, ids } = page();
  const other = add();
  reveal(ids.check);
  press('hall');
  press('notebook');
  assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook']);
  press('hall');
  press(other);
  assert.deepEqual(shown(), ['Factory', 'Check an order', other]);
});

test('coming back to a workspace finds the tabs as they were left, each with its lesson where it was scrolled', () => {
  for (const hall of [true, false]) {
    const { press, add, reveal, choose, scroll, shown, strip, tabs, spaces, ids } = page();
    scroll('notebook', 120);
    const other = add();
    reveal(ids.check);
    scroll(other, 480);
    press('hall');
    if (!hall) press(other);
    const was = structuredClone(tabs().now());
    choose(spaces.road);
    assert.deepEqual(strip(), ['Read one order', 'What things cost', 'hall'], 'only the tab last in front gives up its lesson');
    choose(spaces.factory);
    assert.deepEqual(shown(), ['Factory', 'Check an order', other]);
    assert.deepEqual(tabs().now(), was);
    assert.deepEqual(tabs().back(), { tab: other, scroll: 480, cell: null }, 'its page is put back there');
  }
});

test('a lesson opened again by itself is read from its top, also where it once gave up its tab', () => {
  const { scroll, choose, places, tabs, spaces } = page();
  scroll('notebook', 300);
  choose(spaces.road);
  places.goWorkspace(spaces.factory.id);
  assert.equal(tabs().now().held.notebook?.scroll, 0);
  assert.equal(tabs().back(), null);
});

test('a workspace with nothing in it is gone to from the hall as well', () => {
  const { press, choose, shown, spaces } = page();
  press('hall');
  choose(spaces.empty);
  assert.deepEqual(shown(), ['Empty', null, 'notebook']);
  press('hall');
  choose(spaces.road);
  assert.deepEqual(shown(), ['Road', 'What things cost', 'notebook']);
});

test('in a workspace with nothing in it the tab in front says so, and has its lesson’s name and place again as that is back', () => {
  for (const hall of [false, true]) {
    const { press, choose, scroll, shown, titles, tabs, spaces } = page();
    scroll('notebook', 300);
    const was = structuredClone(tabs().now());
    if (hall) press('hall');
    choose(spaces.empty);
    assert.deepEqual(shown(), ['Empty', null, 'notebook']);
    assert.equal(titles.notebook, NOTHING);
    assert.deepEqual(tabs().now(), was, 'and it holds its lesson all the while');
    if (hall) press('hall');
    choose(spaces.factory);
    assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook']);
    assert.equal(titles.notebook, 'Read one order');
    assert.deepEqual(tabs().now(), was);
    assert.deepEqual(tabs().back(), { tab: 'notebook', scroll: 300, cell: null }, 'its page is put back where it was left');
  }
});

test('a lesson is come back to where it was left, from a workspace with nothing in it', () => {
  const { choose, scroll, tabs, spaces } = page();
  scroll('notebook', 300);
  choose(spaces.empty);
  choose(spaces.factory);
  assert.deepEqual(tabs().back(), { tab: 'notebook', scroll: 300, cell: null });
  // Once it is put there, choosing the workspace one is in already moves nothing.
  tabs().placed();
  choose(spaces.factory);
  assert.equal(tabs().back(), null);
});

test('with two tabs, only the one in front says that nothing is here, and each has its own lesson and place after', () => {
  for (const hall of [false, true]) {
    const { press, add, reveal, choose, scroll, shown, titles, tabs, spaces, ids } = page();
    scroll('notebook', 120);
    const other = add();
    reveal(ids.check);
    scroll(other, 480);
    const was = structuredClone(tabs().now());
    if (hall) press('hall');
    choose(spaces.empty);
    assert.deepEqual(shown(), ['Empty', null, other]);
    assert.deepEqual([titles.notebook, titles[other]], ['Read one order', NOTHING]);
    if (hall) press('hall');
    choose(spaces.factory);
    assert.deepEqual(shown(), ['Factory', 'Check an order', other]);
    assert.deepEqual([titles.notebook, titles[other]], ['Read one order', 'Check an order']);
    assert.deepEqual(tabs().now(), was);
    assert.deepEqual(tabs().back(), { tab: other, scroll: 480, cell: null });
  }
});

test('a tab that said nothing is here is named by its lesson once another is in front, as a press on it shows that lesson', () => {
  const { press, add, reveal, choose, scroll, shown, titles, tabs, spaces, ids } = page();
  scroll('notebook', 120);
  const other = add();
  reveal(ids.check);
  choose(spaces.empty);
  press('hall');
  assert.equal(titles[other], 'Check an order');
  tabs().show();
  assert.deepEqual([...shown(), titles[other]], ['Empty', null, other, NOTHING], 'with the hall put away the empty workspace is there still');
  press('notebook');
  assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook']);
  assert.deepEqual([titles.notebook, titles[other]], ['Read one order', 'Check an order']);
  assert.deepEqual(tabs().back(), { tab: 'notebook', scroll: 120, cell: null });
});

test('a blank tab in an empty workspace is still a new tab, as its page says to open a lesson in it', () => {
  const { add, choose, titles, spaces } = page();
  const other = add();
  choose(spaces.empty);
  assert.equal(titles.notebook, 'Read one order');
  assert.equal(titles[other], 'New tab');
});

test('from an empty workspace, a lesson pressed in the tree begins at its top, also the one the tab holds', () => {
  for (const hall of [false, true])
    for (const which of ['orders', 'check'] as const) {
      const { press, pressed, choose, scroll, shown, tabs, spaces, ids } = page();
      scroll('notebook', 300);
      choose(spaces.empty);
      if (hall) press('hall');
      pressed(spaces.factory, ids[which]);
      assert.deepEqual(shown(), ['Factory', which === 'orders' ? 'Read one order' : 'Check an order', 'notebook']);
      assert.equal(tabs().now().held.notebook?.scroll, 0);
      assert.equal(tabs().back()?.scroll ?? 0, 0);
    }
});

test('a reload in an empty workspace stays there and says so, and its lesson is come back to where it was left', () => {
  for (const hall of [false, true]) {
    const { press, reload, choose, scroll, shown, titles, tabs, spaces } = page();
    scroll('notebook', 300);
    choose(spaces.empty);
    if (hall) press('hall');
    reload();
    assert.deepEqual(shown(), ['Empty', null, hall ? 'hall' : 'notebook']);
    assert.equal(titles.notebook, hall ? 'Read one order' : NOTHING);
    choose(spaces.factory);
    assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook']);
    assert.equal(titles.notebook, 'Read one order');
    assert.deepEqual(tabs().back(), { tab: 'notebook', scroll: 300, cell: null });
  }
});

test('the tab says that nothing is here in the words its page is headed by', () => {
  assert.ok(readFileSync(new URL('./notebookview.tsx', import.meta.url), 'utf8').includes(`?? files[0]?.name ?? '${NOTHING}'}</h2>`));
});

test('a workspace whose lesson another tab holds is shown in that tab, and the hall opened over it stays in front', async () => {
  const { press, add, reveal, choose, shown, tabs, spaces, ids } = page();
  const other = add();
  choose(spaces.road);
  assert.deepEqual(shown(), ['Road', 'What things cost', other]);
  choose(spaces.factory);
  await turn();
  assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook']);
  press(other);
  assert.deepEqual(shown(), ['Road', 'What things cost', other]);
  // Factory opens on its hall until a factory is chosen: it is opened in the same turn, before that tab is gone to.
  choose(spaces.factory);
  press('hall');
  await turn();
  assert.deepEqual(shown(), ['Factory', 'Read one order', 'hall']);
  tabs().show();
  assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook']);
  reveal(ids.check);
  assert.deepEqual(shown(), ['Factory', 'Check an order', 'notebook']);
});

test('a lesson opened in a new tab stays in front, while another tab holds the one that was open before it', async () => {
  // In the same part: the lesson of the first tab is open still as the new tab comes, and is told of once more before the other is opened.
  const one = page();
  const other = one.add();
  one.bench().tell();
  one.reveal(one.ids.check);
  await turn();
  assert.deepEqual(one.shown(), ['Factory', 'Check an order', other]);
  assert.deepEqual(one.strip().slice(0, 2), ['Read one order', 'Check an order']);
  // In another part, which opens on the lesson that the first tab holds.
  const two = page();
  two.choose(two.spaces.road);
  const second = two.add();
  two.pressed(two.spaces.factory, two.ids.check);
  await turn();
  const third = two.add();
  two.pressed(two.spaces.road, two.ids.chips);
  await turn();
  assert.deepEqual(two.shown(), ['Road', 'What a chip is', third]);
  assert.deepEqual([two.tabs().now().held.notebook?.name, two.tabs().now().held[second]?.name], ['What things cost', 'Check an order']);
  // The one that another tab holds is still gone to there, where nothing else was opened since.
  two.pressed(two.spaces.factory, two.ids.check);
  await turn();
  assert.deepEqual(two.shown(), ['Factory', 'Check an order', second]);
});

test('with a program, a simulation or a kept output in front of its one tab, no lesson, part or cell is marked as here, and the tab holds its lesson', () => {
  for (const kind of ['program', 'simulation', 'artifact'] as const) {
    const { puts, press, reveal, reload, scroll, here, shown, tabs, ids } = page();
    assert.deepEqual(here(), ['Part 1', 'Read one order', 1], 'the lesson that is shown, with the cell being read');
    scroll('notebook', 300);
    const was = structuredClone(tabs().now());
    puts(kind);
    assert.deepEqual(here(), [0], kind);
    assert.deepEqual(tabs().now(), was, `${kind}: the tab holds its lesson, its scroll and its cell`);
    reload();
    assert.deepEqual(here(), [0], `${kind}, after a reload`);
    assert.deepEqual(tabs().now(), was);
    if (kind === 'program') reveal(ids.orders);
    else {
      press('notebook');
      assert.deepEqual(tabs().back(), { tab: 'notebook', scroll: 300, cell: null }, `${kind}: its page is put back where it was left`);
    }
    assert.deepEqual(shown(), ['Factory', 'Read one order', 'notebook']);
    assert.deepEqual(here(), ['Part 1', 'Read one order', 1], `${kind}: back to the lesson`);
  }
});

test('with two tabs, something else in front of one leaves the lesson of the other marked as here, and marks both again after', () => {
  for (const kind of ['program', 'simulation', 'artifact'] as const) {
    const { add, puts, press, reveal, here, shown, tabs, ids } = page();
    const other = add();
    reveal(ids.check);
    assert.deepEqual(here(), ['Part 1', 'Read one order', 'Check an order', 1]);
    const was = structuredClone(tabs().now());
    puts(kind);
    assert.deepEqual(here(), ['Part 1', 'Read one order', 0], kind);
    assert.deepEqual(tabs().now(), was);
    press('notebook');
    assert.deepEqual(here(), ['Part 1', 'Read one order', 'Check an order', 1], `${kind}: the other tab, and the one behind it, show their own`);
    press(other);
    assert.deepEqual([shown(), here()], [['Factory', 'Check an order', other], ['Part 1', 'Read one order', 'Check an order', 1]]);
  }
});

/** What main.tsx does as a program is pressed in the tree, and as it is run from its panel, whose output is beside the page; and how many
 *  tabs are titled by a file. */
const pressing = ({ bench, press, tabs, titled }: ReturnType<typeof page>) => ({
  file: (id: string) => {
    bench().open(id);
    if (tabs().front()) return;
    if (tabs().showsFile('program')) return void tabs().show();
    press('program');
  },
  run: () => void tabs().show(),
  named: (name: string) => titled().filter((one) => one === name).length,
});

test('with a simulation or a kept output in front, a program that is no lesson’s cell is pressed and run in one tab', () => {
  for (const kind of ['simulation', 'artifact'] as const) {
    const on = page();
    const loose = on.bench().tree.add('program', 'loose.py', null, { text: 'print(1)' });
    on.puts(kind);
    const { file, run, named } = pressing(on);
    const was = structuredClone(on.tabs().now());
    file(loose.id);
    assert.equal(named('loose.py'), 1, `${kind}: pressed`);
    run();
    assert.equal(named('loose.py'), 1, `${kind}: run`);
    assert.deepEqual([on.front(), on.bench().code?.name], ['notebook', 'loose.py']);
    assert.deepEqual(on.tabs().now(), was, 'the tab holds its lesson still');
  }
});

test('a program pressed with a simulation in front is shown in a tab that can show it, and in its own panel where that is in front or no tab can', () => {
  // The tab under the simulation is blank, and says that it is empty whatever is open: the one with a lesson shows the program.
  const on = page();
  const loose = on.bench().tree.add('program', 'loose.py', null, { text: 'print(1)' });
  const blank = on.add();
  on.puts('simulation');
  pressing(on).file(loose.id);
  assert.equal(on.front(), 'notebook');
  assert.equal(pressing(on).named('loose.py'), 1);
  // The person's own Program panel, in front, stays there with the program in it.
  on.press('program');
  pressing(on).file(loose.id);
  assert.equal(on.front(), 'program');
  // With the first tab closed from under the simulation there is only the blank one.
  const alone = page();
  const other = alone.bench().tree.add('program', 'loose.py', null, { text: 'print(1)' });
  assert.equal(alone.add(), blank);
  alone.puts('simulation');
  alone.close('notebook');
  pressing(alone).file(other.id);
  assert.equal(alone.front(), 'program');
});

/** What Ask says is open behind what is in front: all it lists but that. */
const askedBehind = ({ bench, dock }: ReturnType<typeof page>) => {
  const sight = sightOf(dock(), true);
  return seenPages(bench(), sight).filter((one) => one.id !== aloneIn(bench(), sight.front)?.id).map((one) => one.name);
};

test('behind a simulation or a kept output, a tab that showed a program of no lesson is named by it, shows it when pressed, and is what Ask says is behind', () => {
  for (const kind of ['simulation', 'artifact'] as const) {
    const on = page();
    const was = structuredClone(on.tabs().now());
    on.reveal(on.bench().tree.add('program', 'loose.py', null, { text: 'print(1)' }).id);
    assert.equal(on.titles.notebook, 'loose.py');
    on.puts(kind);
    assert.equal(on.titles.notebook, 'loose.py', `${kind}: the tab behind keeps its name`);
    assert.deepEqual(askedBehind(on), ['loose.py']);
    assert.deepEqual(on.here(), [0]);
    on.press('notebook');
    assert.deepEqual([on.front(), on.bench().code?.name, on.bench().folder.lesson, on.titles.notebook], ['notebook', 'loose.py', null, 'loose.py'], `${kind}: a press shows it`);
    assert.deepEqual(on.tabs().now(), was, 'and the tab holds its lesson all the while');
    // The lesson is come back to as before, from the tree, and is what is behind from then on.
    on.reveal(on.ids.orders);
    assert.equal(on.titles.notebook, 'Read one order');
    on.press(kind === 'simulation' ? 'made' : 'artifacts');
    assert.equal(on.titles.notebook, 'Read one order');
    assert.equal(askedBehind(on)[0], on.bench().tree.titleOf(on.bench().lesson!));
    on.press('notebook');
    assert.deepEqual(on.shown(), ['Factory', 'Read one order', 'notebook']);
  }
});

test('after a reload the tab behind is named by what a press on it shows: the program that was open behind the hall, and the lesson behind a simulation', () => {
  const hall = page();
  hall.reveal(hall.bench().tree.add('program', 'loose.py', null, { text: 'print(1)' }).id);
  hall.press('hall');
  hall.reload();
  assert.deepEqual([hall.titles.notebook, askedBehind(hall)], ['loose.py', ['loose.py']]);
  hall.press('notebook');
  assert.deepEqual([hall.bench().code?.name, hall.titles.notebook], ['loose.py', 'loose.py']);
  // With a simulation open the bench begins with the file that was open behind it; where none is kept, as before that was, with the first of
  // the part, which here is one that nobody had opened.
  for (const isKept of [true, false]) {
    const on = page();
    const loose = on.bench().tree.add('assembly', 'loose', null, { text: 'li t0, 1' });
    on.bench().tree.move(loose.id, null, 0);
    const was = on.bench().code!.id;
    on.puts('simulation');
    if (!isKept) on.forget('moonforge.where');
    on.reload();
    assert.equal(on.bench().code?.id, isKept ? was : loose.id);
    assert.equal(on.titles.notebook, 'Read one order');
    on.press('notebook');
    assert.deepEqual([...on.shown(), on.titles.notebook], ['Factory', 'Read one order', 'notebook', 'Read one order']);
  }
});

test('a tab behind is named by its lesson again, and shows it, once something else is opened than the program it showed', () => {
  const on = page();
  const other = on.add();
  on.reveal(on.ids.check);
  on.reveal(on.bench().tree.add('program', 'loose.py', null, { text: 'print(1)' }).id);
  on.puts('simulation');
  assert.deepEqual([on.titles.notebook, on.titles[other]], ['Read one order', 'loose.py']);
  // The other tab shows its own lesson, and the program is open no more.
  on.press('notebook');
  assert.deepEqual([on.shown(), on.titles[other]], [['Factory', 'Read one order', 'notebook'], 'Check an order']);
  on.press(other);
  assert.deepEqual(on.shown(), ['Factory', 'Check an order', other]);
});

test('behind a new tab with nothing in it, the tab that showed a program of no lesson keeps it too, until a lesson is opened in the new one', () => {
  for (const opens of [false, true]) {
    const on = page();
    on.reveal(on.bench().tree.add('program', 'loose.py', null, { text: 'print(1)' }).id);
    const blank = on.add();
    assert.deepEqual([on.titles.notebook, on.titles[blank], askedBehind(on)], ['loose.py', 'New tab', ['loose.py']]);
    if (opens) on.reveal(on.ids.check);
    assert.equal(on.titles.notebook, opens ? 'Read one order' : 'loose.py');
    on.press('notebook');
    assert.deepEqual([on.shown()[1], on.titles.notebook], opens ? ['Read one order', 'Read one order'] : [null, 'loose.py']);
  }
});

test('a program that is seen in its own panel is in that tab alone, and the tab that showed it has its lesson again', () => {
  const on = page();
  on.reveal(on.bench().tree.add('program', 'loose.py', null, { text: 'print(1)' }).id);
  on.press('program');
  assert.equal(pressing(on).named('loose.py'), 1);
  on.press('notebook');
  assert.deepEqual(on.shown(), ['Factory', 'Read one order', 'notebook']);
});

test('a program in a folder with no lesson marks nothing as here either', () => {
  const { bench, reveal, here } = page();
  const folder = bench().tree.add('folder', 'Tries', null);
  reveal(bench().tree.add('program', 'mine.py', folder.id, { text: 'x' }).id);
  assert.deepEqual(here(), [0]);
});

test('in a part with no lesson open, nothing is marked as here for the tab in front, and its lesson is again once it is back', () => {
  const { places, reveal, here, tabs, spaces, ids, shown } = page();
  const lessons = places.part.id;
  const own = places.addPart('Mine', spaces.factory.projects[0]!.id, false);
  const was = structuredClone(tabs().now());
  places.goTo(own.id);
  assert.deepEqual(shown(), ['Factory', null, 'notebook']);
  assert.deepEqual(here(), [0], 'nor is the part that its lesson is in');
  assert.deepEqual(tabs().now(), was);
  places.goTo(lessons);
  reveal(ids.orders);
  assert.deepEqual(here(), ['Part 1', 'Read one order', 1]);
});

test('a new tab with nothing in it leaves the lesson of the tab it was opened from marked, and nothing once that tab is closed', () => {
  const { add, here, tabs } = page();
  add();
  assert.deepEqual(here().slice(0, -1), ['Part 1', 'Read one order']);
  tabs().keep(closed(tabs().now(), 'notebook'));
  assert.deepEqual(here(), [0], 'the bench has it open still, and no tab shows it');
});

test('the hall or a lesson’s own file in front leaves its lesson marked, as its line is the one lit', () => {
  for (const view of ['hall', 'markdown']) {
    const { press, here } = page();
    press(view);
    assert.deepEqual(here(), ['Part 1', 'Read one order', 1], view);
  }
});

type Page = ReturnType<typeof page>;
/** What may be told of while the same lesson is open behind, and none of which opens anything. */
const NEWS: Readonly<Record<string, (on: Page) => void>> = {
  'a part is renamed here': (on) => on.places.renamePart('Renamed'),
  'a part is renamed in another window': (on) => on.elsewhere(({ places }) => places.renamePart('Renamed', on.places.part.id)),
  'another window goes into another project': (on) => on.elsewhere(({ places }) => places.goTo(on.spaces.road.projects[0]!.parts[0]!.id)),
  'a lesson is finished in another window': (on) => on.elsewhere(({ kept }) => markDone(kept, lineOf(on.places.part.id, on.ids.orders))),
  'a lesson is made in another window, in the part that is open': (on) => on.elsewhere(({ tree }) => void tree(on.places.part.id).addLesson({ title: 'Another', text: '# Another', files: [] })),
  'the agent changes a file of the lesson behind': (on) => void on.bench().write(on.bench().code!.id, 'li t0, 2', undefined, 'agent'),
  'the bench tells of anything at all': (on) => on.bench().tell(),
};
/** The ways a lesson of the part that is open is opened: in the index, by the key for the next one, and by the agent or the palette. */
const OPENS: Readonly<Record<string, (on: Page) => void>> = {
  'pressed in the index': (on) => on.pressed(on.spaces.factory, on.ids.check),
  'by the key for the next lesson': (on) => on.bench().go(1),
  'by the agent': (on) => on.reveal(on.ids.check),
};
/** What is in front, with the index's level and what every tab is titled. */
const looks = (on: Page) => [on.front(), on.level(), on.titled()];

test('a new tab stays in front whatever the bench tells of, with the index and the names as they were, also after a reload', async () => {
  for (const [what, tells] of Object.entries(NEWS))
    for (const reloaded of [false, true]) {
      const on = page();
      const blank = on.add();
      if (reloaded) on.reload();
      const was = looks(on);
      assert.deepEqual(was, [blank, 'all', ['Read one order', 'New tab']]);
      for (let n = 0; n < 2; n += 1) {
        tells(on);
        await turn();
        assert.deepEqual(looks(on), was, `${what}${reloaded ? ', after a reload' : ''}`);
      }
      assert.equal(on.tabs().now().held[blank], undefined, `${what}: it holds nothing still`);
    }
});

test('after any news, a lesson opened goes into the new tab, and the one that is open behind, pressed, brings its own tab forward', async () => {
  /** A lesson opened in a new tab, after what is told: how the page is then. */
  const after = async (tells: (on: Page) => void, opens: (on: Page) => void, reloaded: boolean) => {
    const on = page();
    const blank = on.add();
    if (reloaded) on.reload();
    tells(on);
    await turn();
    opens(on);
    await turn();
    assert.deepEqual([on.shown(), on.titles[blank]], [['Factory', 'Check an order', blank], 'Check an order']);
    return looks(on);
  };
  for (const [what, tells] of Object.entries(NEWS))
    for (const reloaded of [false, true]) {
      for (const [how, opens] of Object.entries(OPENS)) assert.deepEqual(await after(tells, opens, reloaded), await after(() => {}, opens, reloaded), `${what}, then ${how}: as with no news before it`);
      const on = page();
      const blank = on.add();
      if (reloaded) on.reload();
      tells(on);
      await turn();
      on.pressed(on.spaces.factory, on.ids.orders);
      await turn();
      assert.deepEqual([on.shown(), on.level()], [['Factory', 'Read one order', 'notebook'], 'project'], what);
      assert.equal(on.tabs().now().held[blank], undefined, `${what}: and the new tab is there still, with nothing in it`);
      on.press(blank);
      tells(on);
      await turn();
      assert.equal(on.front(), blank, `${what}: it is gone to again, and stays`);
    }
});

test('another workspace gone to from a new tab still shows its lesson there, after news too', async () => {
  const on = page();
  const blank = on.add();
  NEWS['another window goes into another project']!(on);
  await turn();
  on.choose(on.spaces.road);
  await turn();
  assert.deepEqual([on.shown(), on.titles[blank]], [['Road', 'What things cost', blank], 'What things cost']);
});

test('a new tab stays while the lesson behind it, or the part it is in, is deleted here or in another window, and what comes in its place is not put in it', async () => {
  const gone: Readonly<Record<string, (on: Page) => void>> = {
    'the lesson, here': (on) => void on.bench().tree.remove(on.bench().tree.get(on.ids.orders)!.in!),
    'the lesson, in another window': (on) => on.elsewhere(({ tree }) => void tree(on.places.part.id).remove(on.bench().tree.get(on.ids.orders)!.in!)),
    'its part, here': (on) => void on.places.removePart(),
    'its part, in another window': (on) => on.elsewhere(({ places }) => void places.removePart(on.places.part.id)),
  };
  for (const [what, deletes] of Object.entries(gone)) {
    const on = page();
    const other = on.places.addPart('Beside it', on.places.project.id, false);
    const beside = treeIn(on.kept, other).addLesson({ title: 'Beside', text: '# Beside', files: [] }).id;
    const blank = on.add();
    const was = looks(on);
    deletes(on);
    await turn();
    assert.equal(on.bench().tree.get(on.ids.orders), null, what);
    assert.deepEqual([looks(on), on.tabs().now().held[blank]], [was, undefined], what);
    // What the bench has open in its place is opened in the new tab once it is pressed.
    const isPart = what.startsWith('its part');
    if (isPart) on.places.goTo(other.id);
    on.reveal(isPart ? beside : on.ids.check);
    await turn();
    assert.deepEqual([on.front(), on.titles[blank]], [blank, isPart ? 'Beside' : 'Check an order'], what);
  }
});

test('with an empty part or a program of no lesson behind it a new tab stays too, also as a lesson comes there from another window', async () => {
  const behind: Readonly<Record<string, (on: Page) => void>> = {
    'an empty workspace': (on) => on.choose(on.spaces.empty),
    'a program of no lesson': (on) => on.reveal(on.bench().tree.add('program', 'loose.py', on.bench().tree.add('folder', 'Tries', null).id, { text: 'print(1)' }).id),
  };
  for (const [what, opens] of Object.entries(behind))
    for (const reloaded of [false, true]) {
      const on = page();
      opens(on);
      const blank = on.add();
      if (reloaded) on.reload();
      const was = looks(on);
      assert.equal(was[0], blank);
      for (const tells of [NEWS['a part is renamed here']!, NEWS['another window goes into another project']!, NEWS['the bench tells of anything at all']!]) {
        tells(on);
        await turn();
        assert.deepEqual(looks(on), was, `${what}${reloaded ? ', after a reload' : ''}`);
      }
      // A lesson of another window's, where there was none: in the empty part, or in the program's own folder.
      const into = on.bench().code?.in ?? null;
      on.elsewhere(({ tree }) => void tree(on.places.part.id).add('lesson', 'Come since', into, { text: '# Come since' }));
      await turn();
      assert.ok(on.bench().folder.lesson, `${what}: the bench has it open`);
      assert.deepEqual([on.front(), on.level(), on.titles[blank], on.tabs().now().held[blank]], [blank, 'all', 'New tab', undefined], what);
      const { id } = on.bench().folder.lesson!;
      on.reveal(id);
      await turn();
      assert.deepEqual([on.front(), on.tabs().now().held[blank]?.lesson], [blank, id], `${what}: pressed, it opens there`);
    }
});

test('the page does as these tests do: a part gone to shows its lesson, by the tabs, and a workspace is chosen as one come back to', () => {
  const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
  assert.match(read('./main.tsx'), /if \(key === 'moonforge\.workspaces'\) places\.again\(\);[\s\S]{0,200}else if \(isProgress\(key\)\) bench\.tell\(\);/);
  assert.match(read('./main.tsx'), /bench\.enter\(keptIn\(kept, open\), places\.part\.begins, shipped\(places\.part\)\);[\s\S]{0,400}if \(paged\(\)\) app\.openView\('notebook'\);/);
  assert.match(read('./main.tsx'), /returning: \(go\) => tabbing\.returning\(go\)/);
  assert.match(read('./main.tsx'), /if \(!apart && isCode\(one\) && tabbing\.showsFile\(SEEN\[one\.kind\]\[0\]!\)\) return app\.openView\('notebook'\);/);
  assert.match(read('./opening.ts'), /if \(id === 'notebook' && on\.tabbing\(\)\.show\(\)\) return;/);
  assert.match(read('./placecommands.ts'), /const staying = [\s\S]{0,140}on\.returning\(go\);/);
  assert.match(read('./placecommands.ts'), /staying\(\(\) => places\.goWorkspace\(id\)\)/);
  assert.match(read('./pagetabs.tsx'), /queueMicrotask\(work\.start\);/);
  assert.match(read('./pageindex.ts'), /progress: \(\) => progressOf\(doneIn\(kept\.read\(DONE\)\), sectionsNow\(\)\.lesson, reading, on\.shown\(\)\)/);
  assert.match(read('./main.tsx'), /shown: \(\) => tabbing\.shown\(\)/);
  assert.match(read('./main.tsx'), /const sight = \(\) => sightOf\(app\.dock, paged\(\)\);/);
  assert.match(read('./main.tsx'), /simulationSaid\(playingNow\(\), simulationNow\(bench, sight\(\)\)\)[\s\S]{0,80}aheadSaid\(bench, sight\(\)\.front, tabbing\.blank\), beside: besideSaid\(bench, sight\(\)\)/);
  assert.equal(read('./main.tsx').match(/seenPages\(bench, sight\(\)\)/g)?.length, 2, 'the list under Ask’s name, and the one in its panel');
  assert.match(read('./main.tsx'), /function AskSection\([\s\S]{0,300}useHeard\(\(heard\) => app\.listen\(heard\)\);/, 'and it is drawn again as another tab comes to the front');
});
