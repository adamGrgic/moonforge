// The index beside the page in one window and in two: that its head, its search and its lines are of one level at every look, and that a
// press and the keys do what is drawn. The index, its panel (projects.tsx), the page's tabs, the places and Preact are the real ones. In the
// place of a browser stand a few elements, and in the place of the kit's Outline one that reads its lines as it is first drawn and each
// time it is told, and at no other time. How it looks is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Dock } from '../../moonglass/src/core/dock.ts';
import { activate, open as openIn } from '../../moonglass/src/core/dock.ts';
import { Bench } from './bench.ts';
import { lineOf, projectLine } from './dropping.ts';
import { pageDock, pagesOf } from './page.ts';
import { keptIn, Places, shipped } from './places.ts';
import type { Shared } from './shared.ts';
import { added, keptTabs } from './tabbed.ts';
import type { Tabbing } from './tabbing.ts';
import { tabbingOn } from './tabbing.ts';

/** An element, as much of one as Preact asks for. */
class El {
  childNodes: El[] = [];
  parentNode: El | null = null;
  readonly attributes: { name: string; value: string }[] = [];
  readonly namespaceURI = 'http://www.w3.org/1999/xhtml';
  readonly style = {};
  readonly nodeType: number;
  readonly localName: string;
  data: string;
  private readonly hears = new Map<string, (event: object) => void>();
  constructor(localName: string, data = '') {
    this.localName = localName;
    this.nodeType = localName === '#text' ? 3 : 1;
    this.data = data;
  }
  get firstChild(): El | null {
    return this.childNodes[0] ?? null;
  }
  get nextSibling(): El | null {
    const all = this.parentNode?.childNodes ?? [];
    return all[all.indexOf(this) + 1] ?? null;
  }
  insertBefore(one: El, before: El | null) {
    one.remove();
    this.childNodes.splice(before ? this.childNodes.indexOf(before) : this.childNodes.length, 0, one);
    one.parentNode = this;
    return one;
  }
  appendChild(one: El) {
    return this.insertBefore(one, null);
  }
  removeChild(one: El) {
    this.childNodes.splice(this.childNodes.indexOf(one), 1);
    one.parentNode = null;
    return one;
  }
  remove() {
    this.parentNode?.removeChild(this);
  }
  contains(one: El | null): boolean {
    for (let at = one; at; at = at.parentNode) if (at === this) return true;
    return false;
  }
  setAttribute(name: string, value: string) {
    this.removeAttribute(name);
    this.attributes.push({ name, value: String(value) });
  }
  removeAttribute(name: string) {
    const at = this.attributes.findIndex((one) => one.name === name);
    if (at >= 0) this.attributes.splice(at, 1);
  }
  getAttribute(name: string): string | null {
    return this.attributes.find((one) => one.name === name)?.value ?? null;
  }
  addEventListener(name: string, hears: (event: object) => void) {
    this.hears.set(name.toLowerCase(), hears);
  }
  removeEventListener(name: string) {
    this.hears.delete(name.toLowerCase());
  }
  querySelector() {
    return null;
  }
  closest() {
    return null;
  }
  /** Something done to it, heard by it and by all it is in. */
  does(type: string, more: object = {}) {
    for (let at: El | null = this; at; at = at.parentNode) at.hears.get(type)?.call(at, { type, target: this, preventDefault: () => {}, ...more });
  }
  get textContent(): string {
    return this.nodeType === 3 ? this.data : this.childNodes.map((one) => one.textContent).join('');
  }
  all(is: (one: El) => boolean): El[] {
    return this.childNodes.flatMap((one) => [...(is(one) ? [one] : []), ...one.all(is)]);
  }
}

const frames: (() => void)[] = [];
Object.assign(globalThis, {
  document: {
    createElement: (name: string) => new El(name),
    createElementNS: (_space: string, name: string) => new El(name),
    createTextNode: (words: string) => new El('#text', words),
    addEventListener: () => {},
    activeElement: null,
    querySelector: () => null,
    getElementById: () => null,
  },
  requestAnimationFrame: (then: () => void) => frames.push(then),
  cancelAnimationFrame: (at: number) => void (frames[at - 1] = () => {}),
});

// Node reads no .tsx: the panel is put into plain JavaScript by the compiler the types are checked with (scripts/check.mjs).
const MODULES = process.env.MOONGLASS_NODE_MODULES || fileURLToPath(new URL('../../moonglass/node_modules', import.meta.url));
const COMPILER = join(MODULES, '.bin', 'tsc');
const skip = existsSync(COMPILER) ? false : 'moonglass’s compiler (tsc) is not there, which puts the panel into plain JavaScript';
const PANEL = /\/src\/projects\.tsx$/;
const KIT = `
  import { h } from 'preact';
  import { useEffect, useRef, useState } from 'preact/hooks';
  export const useHeard = (listen) => {
    const [, again] = useState(0);
    useEffect(() => listen(() => again((n) => n + 1)), []);
  };
  export const [growIn, shrinkThen, tooltip] = [() => {}, (_tree, _folding, then) => then(), () => ({})];
  export function Outline({ source, head, onOpen }) {
    const [, again] = useState(0);
    const lines = useRef(null);
    lines.current ??= source.nodes();
    useEffect(() => source.listen(() => ((lines.current = null), again((n) => n + 1))), []);
    return h('div', {}, h('input', { 'data-says': head.search.placeholder }), lines.current.map((one) => h('p', { key: one.id, 'data-line': one.id, onClick: () => onOpen(one) }, one.name)));
  }`;
function compiled(): string {
  const folder = mkdtempSync(join(tmpdir(), 'moonforge-panel-'));
  try {
    spawnSync(COMPILER, [fileURLToPath(new URL('./projects.tsx', import.meta.url)), '--noCheck', '--noResolve', '--ignoreConfig', '--types', '', '--module', 'esnext', '--target', 'esnext', '--jsx', 'react-jsx', '--jsxImportSource', 'preact', '--outDir', folder]);
    return readFileSync(join(folder, 'projects.js'), 'utf8');
  } finally {
    rmSync(folder, { recursive: true });
  }
}
const panel = skip ? '' : compiled();
registerHooks({
  resolve: (name, context, next) => next(name, /^preact(\/|$)/.test(name) ? { ...context, parentURL: pathToFileURL(join(MODULES, 'x.js')).href } : context),
  load: (url, context, next) => {
    const source = PANEL.test(url) ? panel : /moonglass\/src\/preact\/index\.ts$/.test(url) ? KIT : null;
    return source === null ? next(url, context) : { format: 'module', source, shortCircuit: true };
  },
});
type Any = (...given: unknown[]) => unknown;
const { h, render } = (skip ? {} : await import('preact')) as unknown as { h: Any; render: Any };
const { Projects } = (skip ? {} : await import('./projects.tsx')) as { Projects: unknown };
const { pageIndex } = (skip ? {} : await import('./pageindex.ts')) as typeof import('./pageindex.ts');

/** Lets everything that waits be done: what is drawn again, the effects of it, and the news one window has of another. */
const settle = async () => {
  for (let n = 0; n < 8; n += 1) {
    await new Promise((then) => setTimeout(then, 1));
    news.splice(0).forEach((one) => one());
    frames.splice(0).forEach((one) => one());
  }
};
const news: (() => void)[] = [];

/** What is kept, as the server has it, and the windows that are open on it. */
function app() {
  const there = new Map<string, string>();
  const open = new Set<{ hears: (key: string, value: string) => void }>();

  /** A window opened as main.tsx opens one: what is kept is read, the panel is drawn, and then the tabs start, before any effect has run.
   *  `begins` is done before that, in the same turn. */
  function opened() {
    const held = new Map(there);
    const heard = new Set<(key: string, value: string) => void>();
    const me = { hears: (key: string, value: string) => (held.set(key, value), heard.forEach((one) => one(key, value))) };
    open.add(me);
    const kept: Shared = {
      read: (key) => held.get(key) ?? null,
      write: (key, value) => {
        if (held.get(key) === value) return;
        held.set(key, value);
        there.set(key, value);
        for (const one of open) if (one !== me) news.push(() => one.hears(key, value));
      },
      listen: (one) => (heard.add(one), () => void heard.delete(one)),
      lasting: true,
    };
    const places = new Places(kept);
    const bench = new Bench(keptIn(kept, places.part.id), places.part.begins, { ships: shipped(places.part) });
    kept.listen!((key) => void (key === 'moonforge.workspaces' && places.again()));

    let dock: Dock = pageDock();
    const docked = new Set<() => void>();
    const kit = {
      get dock() {
        return dock;
      },
      setDock: (next: (was: Dock) => Dock) => ((dock = next(dock)), docked.forEach((one) => one())),
      listen: (one: () => void) => (docked.add(one), () => void docked.delete(one)),
      toasts: { add: () => {} },
      openView: () => {},
    } as unknown as Parameters<typeof pageIndex>[0]['app'];
    let tabs!: Tabbing;
    const reveal = (id: string) => (bench.open(id), void (tabs.front() || tabs.show()));
    const { index, sectionsNow, tellIndex, toSection, toLevel } = pageIndex({ app: kit, bench, places, kept, focus: {} as never, paged: () => true, frontTab: () => tabs.front(), pageNow: () => null, staying: (go) => tabs.returning(go), shown: () => tabs.shown() });
    tabs = tabbingOn({ app: kit, bench, places, kept, tabs: keptTabs(kept), paged: () => true, reveal, level: index.level, toLevel, titled: () => {}, standing: () => ({ scroll: 0, cell: null }) });
    tabs.listen(tellIndex);
    let part = places.part.id;
    places.listen(() => {
      if (places.part.id !== part) {
        bench.enter(keptIn(kept, (part = places.part.id)), places.part.begins, shipped(places.part));
        tabs.show();
      }
      bench.tell();
    });

    const root = new El('body');
    const onOpen = (to: string, component: string) => (places.goTo(to), reveal(component));
    const draw = () => render(h(Projects as never, { app: kit, places, bench, kept, onOpen, onSee: () => {}, sections: { of: sectionsNow, onSection: toSection, ...index } }), root);
    draw();
    queueMicrotask(tabs.start);

    const classed = (name: string) => root.all((one) => (one.getAttribute('class') ?? (one as unknown as { class?: string }).class) === name);
    const lines = () => root.all((one) => one.getAttribute('data-line') !== null);
    const press = async (one: El | undefined) => {
      assert.ok(one, 'it is there to be pressed');
      one.does('click');
      await settle();
    };
    return {
      places,
      bench,
      kept,
      /** The panel drawn again by whatever it stands in, with nothing told to anybody: its head is made anew, and the Outline's lines are not
       *  read again. */
      drawn: async () => (draw(), settle()),
      /** All that the index shows: its head, whether there is a way up, what its search says, and its lines. */
      look: () => ({ head: classed('mf-level-name')[0]!.textContent, up: classed('mf-level-up').length > 0, search: root.all((one) => one.localName === 'input')[0]!.getAttribute('data-says'), lines: lines().map((one) => one.getAttribute('data-line')) }),
      pressUp: () => press(classed('mf-level-up')[0]),
      pressLine: (line: string) => press(lines().find((one) => one.getAttribute('data-line') === line)),
      key: async (key: string, more = {}) => (lines()[0]!.does('keydown', { key, altKey: false, ...more }), settle()),
      /** A new tab, as + opens one. */
      newTab: async () => {
        const { tabs: next, id } = added(tabs.now(), pagesOf(dock)!.tabs);
        tabs.keep(next);
        kit.setDock((was) => openIn(was, id, pagesOf(was)?.id));
        await settle();
        return id;
      },
      toTab: async (id: string) => (kit.setDock((was) => activate(was, id)), settle()),
      /** The window is gone, as one that is closed or loaded again. */
      closes: () => void (open.delete(me), render(null, root)),
    };
  }
  return { opened, there };
}
type Window = ReturnType<ReturnType<typeof app>['opened']>;

/** What the index shows at a level, all of it: the workspace over its projects, or the project over its parts. */
const at = (level: 'all' | 'project', { places: { workspace, project } }: Window) =>
  level === 'all'
    ? { head: workspace.name, up: false, search: 'Search projects', lines: workspace.projects.map((one) => projectLine(one.id)) }
    : { head: project.name, up: true, search: `Search ${project.name}`, lines: project.parts.map((one) => lineOf(one.id)) };
const shows = (window: Window, level: 'all' | 'project', what: string) => assert.deepEqual(window.look(), at(level, window), what);

test('whatever level another window goes to, and whichever project, a window’s head, search and lines stay of the level it had', { skip }, async () => {
  for (const level of ['project', 'all'] as const) {
    const { opened } = app();
    const [first, second] = [opened(), opened()];
    await settle();
    if (level === 'all') await first.pressUp();
    shows(first, level, 'to begin with');
    const other = second.places.projects.find((one) => one.id !== second.places.project.id)!;
    const stays = async (what: string) => {
      shows(first, level, what);
      await first.drawn();
      shows(first, level, `${what}, and the panel alone is drawn again`);
      first.bench.tell();
      await settle();
      shows(first, level, `${what}, and all of it is drawn again`);
    };
    await second.pressUp();
    shows(second, 'all', 'the second goes up');
    await stays('the second is up');
    await second.pressLine(projectLine(second.places.project.id));
    shows(second, 'project', 'the second goes down');
    await stays('the second is down');
    await second.pressUp();
    await stays('the second is up again');
    await second.pressLine(projectLine(other.id));
    assert.equal(second.places.project.id, other.id);
    shows(second, 'project', 'the second goes into another project');
    await stays('the second is in another project');
    second.places.renamePart('Mine now');
    await settle();
    await stays('the second renames a part');
  }
});

test('up from a project and down into one do what they say, by a press and by the keys, whatever level another window is at', { skip }, async () => {
  const { opened } = app();
  const [first, second] = [opened(), opened()];
  await settle();
  const other = first.places.projects.find((one) => one.id !== first.places.project.id)!;
  const ups = { 'a press': () => first.pressUp(), Backspace: () => first.key('Backspace'), 'Alt+Up': () => first.key('ArrowUp', { altKey: true }) };
  const its = first.places.project.id;
  for (const [how, up] of Object.entries(ups)) {
    for (const elsewhere of ['all', 'project'] as const) {
      const go = async () => {
        if (second.look().up !== (elsewhere === 'project')) await (elsewhere === 'all' ? second.pressUp() : second.pressLine(projectLine(second.places.project.id)));
        shows(second, elsewhere, 'the other window');
        await first.drawn();
      };
      await go();
      await up();
      shows(first, 'all', `up by ${how}, the other at ${elsewhere}`);
      await go();
      await first.pressLine(projectLine(other.id));
      assert.equal(first.places.project.id, other.id);
      shows(first, 'project', `down into another, the other at ${elsewhere}`);
      await up();
      await go();
      await first.pressLine(projectLine(its));
      assert.equal(first.places.project.id, its);
      shows(first, 'project', `down into the first again, the other at ${elsewhere}`);
    }
  }
});

test('a window opened after begins at the level last gone to, in whichever window that was', { skip }, async () => {
  const { opened, there } = app();
  const [first, second] = [opened(), opened()];
  await settle();
  // A blank tab in front keeps the level a window begins with: a lesson's tab has the index at its project.
  await second.newTab();
  shows(second, 'all', 'a blank tab has the index at the top');
  assert.equal(there.get('moonforge.level'), 'all');
  assert.equal(opened().look().up, false);
  await first.pressUp();
  await first.pressLine(projectLine(first.places.project.id));
  assert.equal(there.get('moonforge.level'), 'project');
  assert.equal(opened().look().up, true);
  // The second is at the top all the while, and going there again is going there last.
  shows(second, 'all', 'and the second is where it was');
  await second.pressLine(projectLine(second.places.project.id));
  await second.pressUp();
  assert.equal(opened().look().up, false);
});

test('a window that is loaded again as its lesson’s tab brings the index to another level has its head and its lines of that one', { skip }, async () => {
  const { opened } = app();
  const was = opened();
  await settle();
  await was.pressUp();
  shows(was, 'all', 'up before it is loaded again');
  was.closes();
  // The tabs start once the index is drawn, and before it hears anything: its tab has a lesson, whose level is its project's.
  const now = opened();
  assert.equal(now.look().up, false, 'as it is first drawn');
  await settle();
  shows(now, 'project', 'once its tabs have started');
  await now.pressUp();
  await now.pressLine(projectLine(now.places.projects.at(-1)!.id));
  shows(now, 'project', 'and a press on a project goes into it');
});

test('a tab gone back to has the index at the level it has there, whatever another window did meanwhile', { skip }, async () => {
  const { opened } = app();
  const [first, second] = [opened(), opened()];
  await settle();
  const blank = await first.newTab();
  shows(first, 'all', 'a new tab');
  await second.pressUp();
  await second.pressLine(projectLine(second.places.project.id));
  await first.toTab('notebook');
  shows(first, 'project', 'the lesson’s tab');
  await second.pressUp();
  await first.toTab(blank);
  shows(first, 'all', 'the new tab again');
  await first.toTab('notebook');
  shows(first, 'project', 'and the lesson’s');
});

test('main.tsx gives the tabs the level of the index itself, and nothing else writes it', () => {
  const read = (file: string) => readFileSync(new URL(file, import.meta.url), 'utf8');
  assert.ok(/pageTabs\(\{[^\n]* level: index\.level, toLevel, /.test(read('./main.tsx')), 'the tabs are given both');
  for (const file of ['./main.tsx', './projects.tsx']) assert.ok(!/\bLEVEL\b|moonforge\.level/.test(read(file)), file);
});
