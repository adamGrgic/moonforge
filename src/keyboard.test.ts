// Where the keyboard is once what had it is gone, which menu a line has, and where F2 and Delete are of a line and where of what is open
// (what they do there is in placecommands.test.ts). No test here has a page: a few elements stand in for it, which take the keyboard and lose
// it as a browser's do. That the kit's own notice takes its button away so is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { dock, group } from '../../moonglass/src/core/dock.ts';
import { beforeLine } from './before.ts';
import { lineOf, projectLine } from './dropping.ts';
import { landOn, type Landing, lineContexts, menuOf, NAMED, ON_LINE } from './keyboard.ts';
import { newLine } from './newlessons.ts';
import { sectionLine } from './page.ts';

(globalThis as { CSS?: unknown }).CSS ??= { escape: (text: string) => text };

/** A page with some elements, by name, of which those `folded` take no keyboard, and its frames, gone through by hand. */
function page(drawn: readonly string[], folded: readonly string[] = []) {
  const body = { name: 'body' };
  const there = new Set(drawn);
  let has: object | null = body;
  const elements = new Map(['line', 'front', 'undo', 'code'].map((name) => [name, { name, focus: () => void (there.has(name) && !folded.includes(name) && (has = elements.get(name)!)) }] as const)) as Map<string, { name: string; focus: () => void }>;
  let [time, waiting] = [0, [] as (() => void)[]];
  const asked: string[] = [];
  const on = {
    page: { get activeElement() { return has; }, body, querySelector: (which: string) => (asked.push(which), there.has('line') ? elements.get('line')! : null) },
    frame: (then: () => void) => void waiting.push(then),
    now: () => time,
  } as unknown as Landing;
  return {
    on,
    asked,
    front: () => (there.has('front') ? elements.get('front')! : null) as unknown as HTMLElement | null,
    focus: (name: string) => elements.get(name)!.focus(),
    /** Taken away: the browser gives the keyboard it had to the page itself. */
    gone: (name: string) => (there.delete(name), has === elements.get(name) && (has = body)),
    /** So many frames, of 16 ms each. */
    frames: (count: number) => {
      for (let n = 0; n < count; n++) {
        const now = waiting;
        [waiting, time] = [[], time + 16];
        now.forEach((one) => one());
      }
      return waiting.length;
    },
    has: () => (has as { name: string }).name,
  };
}

test('once Undo is pressed and its notice is gone, the keyboard is on the line of the part, also where the notice leaves slowly', () => {
  for (const slow of [0, 20]) {
    const { on, front, focus, gone, frames, has, asked } = page(['line', 'front', 'undo']);
    focus('undo');
    landOn('p-1', front, on);
    frames(slow);
    assert.equal(has(), 'undo', 'while it is there it keeps it');
    gone('undo');
    assert.equal(has(), 'body');
    assert.equal(frames(1), 0, 'and nothing is waited for after');
    assert.equal(has(), 'line');
    assert.deepEqual(asked, [`.mf-projects [data-line="${lineOf('p-1')}"]`]);
  }
});

test('where the line of the part is gone or folded away, the keyboard is on what the page has in front', () => {
  for (const [drawn, folded] of [[['front'], []], [['line', 'front'], ['line']]] as const) {
    const { on, front, frames, has } = page(drawn, folded);
    landOn('p-1', front, on);
    frames(1);
    assert.equal(has(), 'front');
  }
});

test('code that is being written keeps the keyboard, and after a second nothing is waited for', () => {
  const { on, front, focus, gone, frames, has } = page(['line', 'front', 'code']);
  focus('code');
  landOn('p-1', front, on);
  assert.equal(frames(100), 0);
  assert.equal(has(), 'code');
  gone('code');
  frames(10);
  assert.equal(has(), 'body');
});

test('new lessons put in, left, undone or put in by another window before leave the keyboard on their part', () => {
  const commands = readFileSync(new URL('./placecommands.ts', import.meta.url), 'utf8');
  const [, newLessons = ''] = /const newLessons = async ([\s\S]*?)\n  \};\n/.exec(commands) ?? [];
  assert.match(newLessons, /const land = \(\) => landOn\(part, inFront\);/);
  assert.match(newLessons, /if \(typeof came === 'string'\) return \(app\.toasts\.add\(came, \{ kind: 'error' \}\), land\(\)\);/);
  assert.match(newLessons, /label: 'Undo', run: \(\) => \(came\.back\(\), bench\.tell\(\), land\(\)\)/);
  assert.match(newLessons, /bench\.tell\(\);\n    land\(\);$/);
});

test('F2 and Delete are of the line on every line of Projects, of what is open anywhere else, and of nothing where something is typed', () => {
  const app = new MoonGlass(dock(group('only', ['lesson'])));
  app.contexts.add({ id: 'not-typing', name: 'While nothing is typed', depth: 1, applies: (at) => (at as unknown as { typed?: boolean } | null)?.typed !== true });
  const { named, onLine } = lineContexts(app);
  assert.deepEqual([named, onLine], [NAMED, ON_LINE]);
  const bindings = [['f2', 'component.rename', named], ['delete', 'component.remove', named], ['f2', 'line.rename', onLine], ['delete', 'line.remove', onLine]].map(([keys, command, context]) => ({ keys, command, context, layer: 'builtin' }));
  for (const { command } of bindings) app.commands.add({ id: command!, name: command!, run: () => {} });
  app.keymaps.add({ id: 'names', bindings } as Parameters<typeof app.keymaps.add>[0]);
  const at = (line: string | null, typed = false) => ({ typed, closest: (which: string) => (which === '.mf-projects [data-line]' && line !== null ? { getAttribute: () => line } : null) }) as unknown as Element;
  const does = (where: Element) => ['f2', 'delete'].map((key) => app.pressed(key, where)?.command ?? null);
  for (const line of [projectLine('w-1'), lineOf('p-1'), lineOf('p-1', 'f-loop'), sectionLine(1), beforeLine('p-1', null), newLine('p-1', 'numbers')]) assert.deepEqual(does(at(line)), ['line.rename', 'line.remove'], line);
  assert.deepEqual(does(at(null)), ['component.rename', 'component.remove']);
  assert.deepEqual(does(at(null, true)), [null, null]);
});

test('a line has the menu of what it is, and a section, an output, old lessons and new ones have none', () => {
  assert.deepEqual([projectLine('w-1'), lineOf('p-1'), lineOf('p-1', 'f-loop')].map(menuOf), ['project', 'part', 'component']);
  assert.deepEqual([sectionLine(1), sectionLine(1, lineOf('p-1', 'l-loop')), `${lineOf('p-1', 'loop')}:registers`, beforeLine('p-1', null), beforeLine('p-1', 'f-1'), newLine('p-1', 'numbers'), '', null].map(menuOf), Array(8).fill(null));
  // The tree asks the same of a line as the keys do, so that no key does what the line's own menu has not.
  assert.match(readFileSync(new URL('./projects.tsx', import.meta.url), 'utf8'), /lineMenu=\{\(node\) => menuOf\(node\.id\)\}/);
});
