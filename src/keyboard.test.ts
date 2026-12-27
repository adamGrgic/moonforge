// Where the keyboard is once what had it is gone, and what F2 and Delete do on the line that offers new lessons. No test here has a page:
// a few elements stand in for it, which take the keyboard and lose it as a browser's do. That the kit's own notice takes its button away so
// is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { dock, group } from '../../moonglass/src/core/dock.ts';
import { lineOf } from './dropping.ts';
import { landOn, type Landing, NAMED, namedContext } from './keyboard.ts';
import { newLine } from './newlessons.ts';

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

test('Undo of new lessons that the agent put in leaves the keyboard on their part, or on what the page has in front', () => {
  const main = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');
  assert.match(main, /putIn: \(says, back, part\) => [^\n]*label: 'Undo', run: \(\) => \(staying\(back\), landOn\(part, inFront\)\)/);
});

test('F2 and Delete do nothing on the line that offers new lessons, and on any other what they did', () => {
  const app = new MoonGlass(dock(group('only', ['lesson'])));
  app.contexts.add({ id: 'not-typing', name: 'While nothing is typed', depth: 1, applies: (at) => (at as unknown as { typed?: boolean } | null)?.typed !== true });
  for (const id of ['component.rename', 'component.remove']) app.commands.add({ id, name: id, run: () => {} });
  const context = namedContext(app);
  assert.equal(context, NAMED);
  app.keymaps.add({ id: 'names', bindings: [{ keys: 'f2', command: 'component.rename', context, layer: 'builtin' }, { keys: 'delete', command: 'component.remove', context, layer: 'builtin' }] } as Parameters<typeof app.keymaps.add>[0]);
  const at = (line: string | null, typed = false) => ({ typed, closest: (which: string) => (which === '[data-line]' && line !== null ? { getAttribute: () => line } : null) }) as unknown as Element;
  const does = (where: Element) => ['f2', 'delete'].map((key) => app.pressed(key, where)?.command ?? null);
  assert.deepEqual(does(at(newLine('p-1', 'numbers'))), [null, null]);
  for (const line of [lineOf('p-1'), lineOf('p-1', 'f-loop'), null]) assert.deepEqual(does(at(line)), ['component.rename', 'component.remove'], String(line));
  assert.deepEqual(does(at(null, true)), [null, null], 'nor where something is typed');
  assert.match(readFileSync(new URL('./placecommands.ts', import.meta.url), 'utf8'), /bind\(\{ f2: 'component\.rename', delete: 'component\.remove' \}, namedContext\(app\)\);/);
});
