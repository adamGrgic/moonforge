// What the keys do on a line of the Projects tree, beside what that line's own menu does: Delete, F2, Copy and the rest act on the line the
// keyboard is on, and never on another thing that is open. The commands, the menus, the places and the kit's own keys are the real ones.
// The questions asked are answered here, and a few elements stand in for the tree as it is drawn: one for each of its lines, which takes
// the keyboard, and loses it once its line is gone. How a page draws them is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { OutlineNode } from '../../moonglass/src/core/outline.ts';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { dock, group } from '../../moonglass/src/core/dock.ts';
import { beforeLine } from './before.ts';
import { Bench } from './bench.ts';
import type { Taught } from './course/packs.ts';
import { packsOf } from './course/packs.ts';
import type { Deleted } from './deleted.ts';
import { lineOf, projectLine } from './dropping.ts';
import { menuOf, tellChosen, usedTree } from './keyboard.ts';
import { newLine } from './newlessons.ts';
import { sectionLine } from './page.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { projectNodes } from './projectlines.ts';
import { SETS, teach } from './tree.ts';
import { undoSaid } from './undoing.ts';

/** What was asked, by its title, and what is answered: a name, or whether one is sure. */
const asked: string[] = [];
let answer: string | boolean | null = null;
Object.assign(globalThis, { askedHere: ({ title }: { title: string }) => (asked.push(title), Promise.resolve(answer)) });
// What is drawn is not loaded: node reads no .tsx. In its place stands only what placecommands.ts takes of each.
const INSTEAD: readonly [RegExp, string][] = [
  [/moonglass\/src\/preact\/index\.ts$/, 'export const askWords = globalThis.askedHere, askSure = globalThis.askedHere, focusOutlineSearch = () => {};'],
  [/\/newlessonsview\.tsx$/, 'export const askNewLessons = () => Promise.resolve(null);'],
  [/\/deletedview\.tsx$/, 'export const showDeleted = (...given) => void (globalThis.deletedShown = given);'],
  [/\/tidyview\.tsx$/, 'export const askTidy = () => Promise.resolve(null);'],
  [/\/projects\.tsx$/, "export * from './dropping.ts'; export const LABEL = 'Projects';"],
];
registerHooks({
  load: (url, context, next) => {
    const source = INSTEAD.find(([which]) => which.test(url))?.[1];
    return source === undefined ? next(url, context) : { format: 'module', source, shortCircuit: true };
  },
});
const { placeCommands } = await import('./placecommands.ts');

const [LOOP, ADDER, LIST] = ['mine-loop', 'mine-adder', 'mine-list'];
const LESSONS = [[LOOP, 'Add up with a loop', 'loop.py'], [ADDER, 'On your own: an adder', 'adder.py'], [LIST, 'A list in memory', 'list.py']] as const;
const taught = ([id, title, file]: readonly [string, string, string]) => ({ id, title, lesson: `Words.\n\n\`\`\`file\n${file}\n\`\`\``, file, start: `# ${id}`, tests: 'check()' });
/** A course that ships, as the packer gives it: a part of three lessons, and one of one. */
const packs = packsOf([{ id: 'asm', name: 'Assembly course', parts: [{ id: 'loops', name: '1 · Loops', lessons: LESSONS.map(taught) }, { id: 'calls', name: '2 · Calls', lessons: [taught(['mine-call', 'A call', 'call.py'])] }] }]);
for (const part of packs[0]!.parts) SETS[part.id] = part.lessons as Taught[];
teach([], true);

interface Row {
  line: string;
  focus: () => void;
}
const wait = () => new Promise<void>((done) => setImmediate(done));

/** The app with that course open at "Add up with a loop", and a project of one's own beside it, of two parts with things in them. */
function started() {
  // The kit's app is made with no page there, as in the other tests: it listens to one where it finds one.
  Object.assign(globalThis, { document: undefined });
  const app = new MoonGlass(dock(group('only', ['projects', 'notebook'])));
  asked.length = 0;
  answer = null;
  const held = new Map<string, string>();
  const kept: Kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const places = new Places(kept, packs, { known: true });
  places.goTo('loops');
  const mine = places.addProject('Mine', { go: false, part: 'Notes' });
  const [notes] = mine.parts;
  const more = places.addPart('More', mine.id, false);
  const bench = new Bench(keptIn(kept, 'loops'), 'loops', { ships: true });
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  const own = treeOf(notes!);
  const folder = own.add('folder', 'Sums', null);
  const file = own.add('assembly', 'sum.s', folder.id, { text: '# sum' });
  own.add('program', 'tail.py', null);
  bench.open(LOOP);
  let open = places.part.id;
  places.listen(() => {
    // As main.tsx does: another part's things take the place of those of the one before, and its lesson is opened.
    if (places.part.id !== open) {
      bench.enter(keptIn(kept, (open = places.part.id)), places.part.begins, places.part.id === 'loops');
      app.openView('notebook');
    }
    bench.tell();
  });

  // The page: each line of the tree is one element for as long as it is drawn.
  const extra: { after: string; line: string; deep: number }[] = [];
  const body = { tagName: 'BODY', closest: () => null };
  const elements = new Map<string, Row>();
  let has: unknown = body;
  const asItIs = () => {
    const all: { line: string; deep: number; name?: string }[] = [];
    const walk = (nodes: readonly OutlineNode[], deep: number) => {
      for (const one of nodes) {
        all.push({ line: one.id, deep, name: one.name });
        for (const each of extra) if (each.after === one.id) all.push(each);
        walk(one.children ?? [], deep + 1);
      }
    };
    walk(projectNodes(places, treeOf, { done: new Set(), open: () => true }), 1);
    return all;
  };
  // The search box at its head: with words in it, only the lines whose names have them are drawn, one under another.
  const box = { tagName: 'INPUT', type: 'search', value: '', caret: 0, matches: () => true, getAttribute: () => null, closest: (which: string) => (which === '.mf-projects' ? panel : which.includes('input') ? box : null), focus: () => void (has = box), setSelectionRange: (from: number) => void (box.caret = from) };
  // Each line says whether it is chosen, as the kit's do; one that is not drawn says nothing.
  const says = (line: string, name: string) => (name === 'data-line' ? line : name === 'aria-selected' ? String(chosen.includes(line)) : null);
  const panel: object = { name: 'the panel', isConnected: true, querySelector: (which: string) => (which === '.mg-outline input' ? box : null), querySelectorAll: () => rows.map((one) => ({ getAttribute: (name: string) => says(one.line, name) })) };
  // The page may draw the tree a second time, folded away: it has the same lines and none of them chosen.
  const away: object = { name: 'the other panel', isConnected: true, querySelectorAll: () => rows.map((one) => ({ getAttribute: (name: string) => (name === 'aria-selected' ? 'false' : says(one.line, name)) })) };
  usedTree(panel as Element);
  const found = () => (box.value ? asItIs().filter((one) => one.name?.includes(box.value)).map((one) => ({ ...one, deep: 1 })) : asItIs());
  const elementOf = ({ line, deep }: { line: string; deep: number }): Row => {
    const made: Row = elements.get(line) ?? ({ line, focus: () => void (has = made) } as Row);
    elements.set(line, made);
    return Object.assign(made, { getAttribute: (name: string) => (name === 'data-line' ? line : name === 'aria-level' ? String(deep) : null), closest: (which: string) => (which === '.mf-projects' ? panel : which.includes('[data-line]') ? made : null) });
  };
  // It is drawn again once a frame, after what waited for that frame: until then a line that was deleted is there still.
  let rows: Row[] = [];
  const draw = () => {
    rows = found().map(elementOf);
    if (elements.has((has as Row).line) && !rows.includes(has as Row)) has = body;
  };
  const frames: (() => void)[] = [];
  let time = 0;
  // The page of the part that is open: as the kit opens it, it gives the keyboard to the first thing there to be pressed, with a mark.
  const marks = new Set<string>();
  const first: object = { checkVisibility: () => true, matches: () => true, setAttribute: (name: string) => marks.add(name), removeAttribute: (name: string) => marks.delete(name), addEventListener: () => {}, getAttribute: () => null, hasAttribute: () => false, closest: (which: string) => (which === '[data-opened]' && marks.has('data-opened') ? first : null), focus: () => void (has = first) };
  const view = { contains: (one: unknown) => one === first, querySelectorAll: () => [first], querySelector: () => first, matches: () => false, checkVisibility: () => true, getAttribute: () => null, closest: () => null };
  Object.defineProperty(performance, 'now', { configurable: true, value: () => time });
  Object.assign(globalThis, {
    document: { body, get activeElement() { return has; }, querySelectorAll: (which: string) => (which === '.mf-projects' ? [panel] : which.startsWith('.mf-projects') ? rows : []), querySelector: (which: string) => (which.includes('notebook') ? view : null), getElementById: () => null },
    CSS: { escape: (text: string) => text },
    requestAnimationFrame: (then: () => void) => frames.push(then),
  });

  app.contexts.add({ id: 'not-typing', name: 'While nothing is typed', depth: 1, applies: (at) => (at as unknown as { typed?: boolean } | null)?.typed !== true });
  const said: string[] = [];
  let chosen: readonly string[] = [];
  let repeats = false;
  let maps = 0;
  const notices: { text: string; action?: { label: string; run: () => void } }[] = [];
  const add = app.toasts.add.bind(app.toasts);
  app.toasts.add = ((text: string, more: { action?: { label: string; run: () => void } } = {}) => (notices.push({ text, ...more }), add(text, more as never))) as typeof app.toasts.add;
  placeCommands({
    app,
    bench,
    places,
    kept,
    say: (words) => void said.push(words),
    bind: (map, context) => void app.keymaps.add({ id: `map-${maps++}`, bindings: Object.entries(map).map(([keys, command]) => ({ keys, command, context: context ?? 'anywhere', layer: 'builtin' })) } as Parameters<typeof app.keymaps.add>[0]),
    acts: () => [],
    offerTidy: false,
    treeOf,
    reveal: (id) => bench.open(id),
    repeats: () => repeats,
    returning: (go) => go(),
    entered: () => {},
  });
  const settle = async () => {
    for (let n = 0; n < 3; n++) await wait();
    // Every frame there is to come, and so more than the second a line is waited for.
    for (let n = 0; frames.length && n < 200; n++) {
      time += 16;
      frames.splice(0).forEach((one) => one());
      draw();
    }
    draw();
  };
  /** What there is, by name, to see what went and what was renamed. */
  const everything = () => JSON.stringify(places.projects.map((one) => [one.name, one.parts.map((part) => [part.name, treeOf(part).all.map((each) => [each.id, each.name])])]));
  return {
    app, places, bench, treeOf, said, notices, extra, more, mine, everything, settle,
    line: { file: lineOf(notes!.id, file.id), folder: lineOf(notes!.id, folder.id), part: lineOf(notes!.id), lastPart: lineOf(more.id), project: projectLine(mine.id), adder: lineOf('loops', ADDER), adderFolder: lineOf('loops', `f-${ADDER}`), adderLesson: lineOf('loops', `l-${ADDER}`), loop: lineOf('loops', LOOP) },
    talk: (part: string) => lineOf(part, treeOf(places.partOf(part)!).all.find((one) => one.kind === 'conversation')!.id),
    /** Lines chosen together, or none, which the tree shows and says. */
    choose: (...lines: string[]) => (draw(), (chosen = lines), tellChosen(panel as Element, lines)),
    /** The same lines chosen, of which the tree says nothing. */
    chooseUnsaid: (...lines: string[]) => void (chosen = lines),
    /** What the tree that is folded away says is chosen in it. */
    awaySays: (...lines: string[]) => tellChosen(away as Element, lines),
    draw,
    go: (line: string) => (draw(), rows.find((one) => one.line === line)!.focus()),
    /** The keyboard on something that is in this of the page, by its role, and in no line of the tree; or nowhere. */
    elsewhere: (role: string | null = 'main') => void (has = role === null ? body : { tagName: 'BUTTON', closest: (which: string) => (which.includes(`role="${role}"`) ? {} : null) }),
    at: () => (has as Row).line ?? null,
    /** Types this in the search box, as a person does, and the tree is narrowed to what is found. */
    search: (words: string) => (box.focus(), (box.value = words), draw()),
    /** What is in the search box and where the caret is in it, where the keyboard is there. */
    inSearch: () => (has === box ? [box.value, box.caret] : null),
    /** The lines that are drawn: those found, while something is searched for. */
    shown: () => rows.map((one) => one.line),
    lines: () => asItIs().map((one) => one.line),
    /** A key pressed where the keyboard is, or one that is held and says so again: the kit runs what it is bound to there, which is answered. */
    press: (keys: string, again = false) => ((repeats = again), app.pressed(keys, has as Element)?.command ?? null),
    menu: (line: string, item: string) => {
      const which = menuOf(line);
      const one = which && [...app.menus.get(which)!.items(line)].find((each) => 'id' in each && each.id === item);
      if (one && 'run' in one) void one.run?.();
      return !!one;
    },
  };
}
type On = ReturnType<typeof started>;
const RENAME = 'Another name';

test('Delete on another line than the one that is open takes away what that line is, and what is open is there and open still', async () => {
  const on = started();
  assert.equal(on.bench.chosen, LOOP);
  for (const line of [on.line.adder, on.line.adderFolder]) {
    on.go(line);
    on.press('delete');
    await on.settle();
    assert.equal(on.lines().includes(line), false);
    assert.equal(on.bench.tree.get(LOOP)?.name, 'loop.py');
    assert.equal(on.bench.chosen, LOOP);
  }
  assert.deepEqual(on.notices.map((one) => one.text), ['adder.py was deleted', 'On your own: an adder was deleted']);
});

test('F2 on that line names the line, and renames it', async () => {
  const on = started();
  on.go(on.line.adder);
  answer = RENAME;
  on.press('f2');
  await on.settle();
  assert.deepEqual(asked, ['Rename adder.py']);
  assert.deepEqual([ADDER, LOOP].map((id) => on.bench.tree.get(id)?.name), [RENAME, 'loop.py']);
});

/** The lines that have a Rename and a Delete, of every kind: in the part that is open and in another, of one's own and as it ships, and
 *  the one that is itself open. */
const NAMED: readonly [string, (on: On) => string][] = [
  ['a file', (on) => on.line.adder],
  ['the file that is open', (on) => on.line.loop],
  ['a lesson', (on) => on.line.adderLesson],
  ['a folder that ships', (on) => on.line.adderFolder],
  ['an output that was kept', (on) => lineOf('loops', on.bench.tree.keep(on.bench.tree.get(ADDER)!, 'picture', 'Kept', '').id)],
  ['a file of another part', (on) => on.line.file],
  ['a folder of another part', (on) => on.line.folder],
  ['another part', (on) => on.line.part],
  ['the part that is open', () => lineOf('loops')],
  ['another project', (on) => on.line.project],
  ['the project that is open', () => projectLine('asm')],
];

test('on a line of each kind the key does what the menu of the line does: the same is asked, the same goes, and the same Undo puts it back', async () => {
  for (const [what, lineIn] of NAMED) {
    for (const [key, item] of [['f2', 'rename'], ['delete', 'remove']] as const) {
      const come = async (by: 'key' | 'menu') => {
        const on = started();
        const [line, was, open] = [lineIn(on), on.everything(), on.bench.chosen];
        answer = item === 'rename' ? RENAME : true;
        on.go(line);
        if (by === 'key') on.press(key);
        else assert.ok(on.menu(line, item), `${what} has ${item} in its menu`);
        await on.settle();
        const names = on.everything();
        const at = on.at();
        assert.notEqual(names, was, `${what}: ${key} changed it`);
        if (item === 'remove') {
          assert.equal(on.lines().includes(line), false, `${what} is gone`);
          if (!/open/.test(what)) assert.deepEqual([on.bench.chosen, on.places.part.id], [open, 'loops'], `${what}: what is open is as it was`);
          on.notices.at(-1)!.action!.run();
          await on.settle();
          assert.equal(on.everything(), was, `${what} is back`);
          assert.equal(on.at(), line, `${what}: the keyboard is on the line that came back`);
        }
        // Ids are made anew each time: what is compared is what has a name.
        return [[...asked], on.notices.map((one) => one.text), [...on.said], names.replace(/"[^"]*",("[^"]*"\])/g, '$1'), menuOf(at)];
      };
      const byKey = await come('key');
      assert.deepEqual(byKey, await come('menu'), `${what}: ${key}`);
    }
  }
});

test('a project that is asked of first stays where the answer is no', async () => {
  const on = started();
  const was = on.everything();
  answer = false;
  on.go(on.line.project);
  on.press('delete');
  await on.settle();
  assert.deepEqual(asked, ['Delete Mine?']);
  assert.equal(on.everything(), was);
});

test('on a line whose menu has no Rename or no Delete the key does nothing, and never falls back to what is open', async () => {
  const lines = (on: On): [string, string, readonly string[]][] => [
    ['a section of the open lesson', sectionLine(1), ['f2', 'delete']],
    ['a section of another lesson', sectionLine(1, on.line.adderLesson), ['f2', 'delete']],
    ['an output of a file', `${on.line.loop}:registers`, ['f2', 'delete']],
    ['the line of lessons from before', beforeLine('loops', null), ['f2', 'delete']],
    ['new lessons that are offered', newLine('loops', 'asm'), ['f2', 'delete']],
    ['the conversation', on.talk('loops'), ['delete']],
    ['the conversation of another part', on.talk(on.more.id), ['delete']],
  ];
  for (const at of lines(started()).keys()) {
    const on = started();
    const [what, line, keys] = lines(on)[at]!;
    if (!on.lines().includes(line)) on.extra.push({ after: on.line.loop, line, deep: 9 });
    const was = on.everything();
    answer = RENAME;
    for (const key of keys) {
      on.go(line);
      on.press(key);
      await on.settle();
      assert.equal(on.everything(), was, `${what}: ${key}`);
      assert.equal(on.menu(line, key === 'f2' ? 'rename' : 'remove'), false, `${what} has no such line in its menu`);
    }
    assert.deepEqual([asked, on.notices, on.at()], [[], [], line], what);
  }
});

test('with several lines chosen together each of the six commands of a line takes none, and says how to let the others go', async () => {
  const on = started();
  const was = on.everything();
  on.choose(on.line.adder, on.line.loop);
  answer = RENAME;
  const says = [
    ['line.remove', 'Delete takes one line at a time.'],
    ['line.rename', 'Rename takes one line at a time.'],
    ['line.copy', 'Copy takes one line at a time.'],
    ['line.notebook', 'A notebook is of one line at a time.'],
    ['line.project.remove', 'Delete takes one line at a time.'],
    ['line.project.rename', 'Rename takes one line at a time.'],
  ] as const;
  assert.deepEqual(says.map(([command]) => command).sort(), on.app.commands.list().map((one) => one.id).filter((id) => id.startsWith('line.')).sort(), 'and there are no others');
  for (const [command] of says) (on.go(on.line.adder), on.app.run(command));
  await on.settle();
  assert.deepEqual(on.said, says.map(([, words]) => `${words} Press Escape to let the others go.`));
  assert.deepEqual([on.everything(), asked], [was, []]);
});

test('two lines let go and chosen again after a search are two still, whatever the tree that is folded away says and whether or not they are said again', async () => {
  for (const [what, again] of [['the other tree says that nothing is chosen', (on: On, two: string[]) => (on.choose(...two), on.awaySays())], ['nothing is said of the second choice', (on: On, two: string[]) => on.chooseUnsaid(...two)]] as const) {
    const on = started();
    const two = [on.line.adder, on.line.loop];
    const was = on.everything();
    on.choose(...two);
    on.go(on.line.adder);
    on.press('delete');
    on.choose();
    on.search('adder.py');
    on.search('');
    again(on, two);
    on.go(on.line.adder);
    on.press('delete');
    await on.settle();
    assert.deepEqual([on.everything(), on.said.length, on.notices], [was, 2, []], what);
    // Move, from the menu of either of the two, is of both.
    const move = [...on.app.menus.get('component')!.items(on.line.adder)].find((one) => 'id' in one && one.id === 'move') as unknown as { label: string; items: { label: string; run: () => void }[] };
    assert.equal(move.label, 'Move 2 to', what);
    // The menu is answered with the keyboard in it, and moves as many as it said.
    on.elsewhere('menu');
    on.choose();
    move.items.find((one) => one.label === 'The top of 1 · Loops')!.run();
    await on.settle();
    assert.deepEqual([ADDER, LOOP].map((id) => on.bench.tree.get(id)?.in), [null, null], what);
  }
});

test('one line chosen here is deleted, though the tree that is folded away says that two are chosen there', async () => {
  const on = started();
  on.choose(on.line.adder);
  on.awaySays(on.line.adder, on.line.loop);
  on.go(on.line.adder);
  on.press('delete');
  await on.settle();
  assert.deepEqual([on.bench.tree.get(ADDER), on.said], [null, []]);
});

test('of two lines chosen, one that a search has hidden is chosen still, and Delete takes neither', async () => {
  const on = started();
  const was = on.everything();
  on.choose(on.line.adder, on.line.loop);
  on.search('adder.py');
  on.go(on.line.adder);
  on.press('delete');
  await on.settle();
  assert.deepEqual([on.everything(), on.said.length], [was, 1]);
});

test('once the others are let go, a second Delete takes the line the keyboard is on, and no other that was chosen', async () => {
  for (const left of [[], [lineOf('loops', ADDER)]]) {
    const on = started();
    on.choose(on.line.adder, on.line.loop);
    on.go(on.line.adder);
    on.press('delete');
    on.choose(...left);
    on.press('delete');
    await on.settle();
    assert.deepEqual([on.bench.tree.get(ADDER), on.bench.tree.get(LOOP)?.name, on.said.length], [null, 'loop.py', 1]);
  }
});

test('with the keyboard in the page, in a menu, in a question or nowhere, F2 and Delete do nothing', async () => {
  for (const role of ['main', 'menu', 'dialog', null]) {
    const on = started();
    const was = on.everything();
    answer = RENAME;
    on.elsewhere(role);
    assert.deepEqual([on.press('f2'), on.press('delete')], [null, null], String(role));
    await on.settle();
    assert.deepEqual([on.everything(), asked, on.notices, on.said, on.bench.chosen], [was, [], [], [], LOOP], String(role));
  }
});

test('Rename and Delete of what is open work from the menu and the list of commands, wherever the keyboard is, and Copy and the notebook by their keys too', async () => {
  const on = started();
  answer = RENAME;
  // The keyboard goes back to where it was as the menu closes, which may be a line: the command is of what is open all the same.
  on.go(on.line.adder);
  on.app.run('component.rename');
  await on.settle();
  assert.deepEqual([asked, on.bench.tree.get(LOOP)?.name], [['Rename loop.py'], RENAME]);
  on.app.run('component.remove');
  await on.settle();
  assert.deepEqual([on.bench.tree.get(LOOP), on.bench.tree.get(ADDER)?.name, on.at()], [null, 'adder.py', on.line.adder]);
  on.elsewhere();
  assert.deepEqual([on.press('alt+shift+d'), on.press('alt+m')], ['component.copy', 'notebook.open']);
});

test('the keys the sheet is made of have F2 and Delete once each, by what they do on a line, and none for what is open', () => {
  const { app } = started();
  const bound = (keys: string) => app.bindings().filter((one) => one.keys === keys).map((one) => [app.commands.get(one.command!)!.name, app.contexts.get(one.context!)!.name]);
  assert.deepEqual(bound('f2'), [['Rename the line the keyboard is on, under Projects…', 'On a line of Projects']]);
  assert.deepEqual(bound('delete'), [['Delete the line the keyboard is on, under Projects', 'On a line of Projects']]);
  assert.deepEqual(app.bindings().filter((one) => ['component.rename', 'component.remove'].includes(one.command!)), []);
  // One that is for the palette alone is one that no key reaches, and these each have a key.
  assert.deepEqual(app.commands.list().filter((one) => one.id.startsWith('line.')).map((one) => one.paletteOnly ?? false), Array(6).fill(false));
});

test('Copy, See as a notebook and the two keys of a project go by the line too, and by nothing else where it has none of them', async () => {
  const on = started();
  const names = () => on.bench.tree.all.map((one) => one.name).filter((name) => /^(loop|adder)/.test(name));
  on.go(on.line.adder);
  assert.equal(on.press('alt+shift+d'), 'line.copy');
  assert.deepEqual(names(), ['loop.py', 'adder.py', 'adder 2.py']);
  on.bench.open(LOOP);
  on.go(on.line.adder);
  assert.equal(on.press('alt+m'), 'line.notebook');
  assert.equal(on.bench.chosen, ADDER);

  on.bench.open(LOOP);
  const was = on.everything();
  answer = true;
  for (const [line, keys] of [[on.line.part, ['alt+shift+d', 'alt+m', 'alt+shift+m', 'alt+shift+delete']], [on.line.adder, ['alt+shift+m', 'alt+shift+delete']]] as const) for (const key of keys) (on.go(line), on.press(key));
  await on.settle();
  assert.deepEqual([on.everything(), asked, on.bench.chosen], [was, [], LOOP]);
  on.go(on.line.project);
  on.press('alt+shift+delete');
  await on.settle();
  assert.deepEqual([asked, on.places.projects.some((one) => one.id === on.mine.id), on.places.project.id], [['Delete Mine?'], false, 'asm']);
});

test('after Delete the keyboard is on the line that took the place of the one that went, and Delete again takes that one', async () => {
  const on = started();
  // What is under the folder goes with it, and the next line is the next lesson's.
  const next = lineOf('loops', `f-${LIST}`);
  on.go(on.line.adderFolder);
  on.press('delete');
  await on.settle();
  assert.equal(on.at(), next);
  on.press('delete');
  await on.settle();
  assert.deepEqual([on.lines().includes(next), on.bench.tree.get(LOOP)?.name], [false, 'loop.py']);
});

test('where the part that is open is deleted, the lesson that is opened in its place does not keep the keyboard', async () => {
  const on = started();
  on.go(lineOf('loops'));
  on.press('delete');
  await on.settle();
  assert.deepEqual([on.places.part.id, on.at()], ['calls', lineOf('calls')]);
});

test('the last line of the tree gives the keyboard to the one before it', async () => {
  const on = started();
  on.places.addProject('Last', { go: false });
  on.go(projectLine(on.places.projects.at(-1)!.id));
  const before = on.lines();
  const line = on.at()!;
  answer = true;
  on.press('delete');
  await on.settle();
  assert.equal(on.at(), before[before.indexOf(line) - 1]);
});

test('where the only line found is deleted the keyboard is in the search box, with what was searched for in it, and after Undo on the line that came back', async () => {
  // One of the part that is open, one of another part, and a project, which is asked of first.
  for (const [words, lineIn] of [['adder.py', (on: On) => on.line.adder], ['sum.s', (on: On) => on.line.file], ['Mine', (on: On) => on.line.project]] as const) {
    const on = started();
    const line = lineIn(on);
    answer = true;
    on.search(words);
    assert.deepEqual(on.shown(), [line], words);
    on.go(line);
    on.press('delete');
    await on.settle();
    assert.deepEqual([on.shown(), on.inSearch()], [[], [words, words.length]], `${words}: the caret is after the words, where a Delete that is held takes none of them`);
    const was = on.everything();
    assert.equal(on.press('delete'), null, 'and Delete there is of no line');
    assert.equal(on.everything(), was);
    on.notices.at(-1)!.action!.run();
    await on.settle();
    assert.deepEqual([on.shown(), on.at()], [[line], line], words);
  }
});

test('after Undo the keyboard stays where somebody has put it since, and in the search box where something else is typed there', async () => {
  for (const put of ['main', 'search'] as const) {
    const on = started();
    on.search('adder.py');
    on.go(on.line.adder);
    on.press('delete');
    await on.settle();
    if (put === 'main') on.elsewhere();
    else on.search('add');
    on.notices.at(-1)!.action!.run();
    await on.settle();
    assert.equal(on.at(), null);
    assert.equal(on.inSearch()?.[0] ?? null, put === 'main' ? null : 'add');
    assert.ok(on.lines().includes(on.line.adder));
  }
});

test('where somebody goes elsewhere before the only line found is gone, the search box does not take the keyboard', async () => {
  const on = started();
  on.search('adder.py');
  on.go(on.line.adder);
  on.press('delete');
  on.elsewhere();
  await on.settle();
  assert.deepEqual([on.shown(), on.at(), on.inSearch()], [[], null, null]);
});

test('of two lines found, where one is deleted the keyboard is on the other', async () => {
  for (const [from, to] of [[0, 1], [1, 0]] as const) {
    const on = started();
    const two = [on.line.loop, lineOf('loops', LIST)];
    on.bench.tree.rename(LIST, 'my loop.py');
    on.search('loop.py');
    assert.deepEqual(on.shown(), two);
    on.go(two[from]!);
    on.press('delete');
    await on.settle();
    assert.deepEqual([on.at(), on.inSearch()], [two[to], null]);
  }
});

test('Delete pressed again before the keyboard is on the next line takes nothing, and what is open least of all', async () => {
  const on = started();
  on.go(on.line.adder);
  on.press('delete');
  const was = on.everything();
  on.draw();
  assert.equal(on.at(), null, 'the line is gone, and the keyboard is nowhere yet');
  assert.equal(on.press('delete'), null);
  assert.equal(on.press('f2'), null);
  assert.equal(on.everything(), was);
  await on.settle();
  assert.equal(on.press('delete'), 'line.remove', 'and once it is there, that line is what it takes');
  await on.settle();
});

test('a key that is held deletes one thing, and pressed anew the next', async () => {
  const on = started();
  on.go(on.line.adderFolder);
  on.press('delete');
  await on.settle();
  const [was, next] = [on.everything(), on.at()];
  assert.equal(next, lineOf('loops', `f-${LIST}`));
  for (let n = 0; n < 30; n++) {
    assert.equal(on.press('delete', true), 'line.remove', 'the key is still taken, so that nothing else hears it');
    await on.settle();
  }
  assert.deepEqual([on.everything(), on.at(), on.notices.length], [was, next, 1]);
  on.press('delete');
  await on.settle();
  assert.deepEqual([on.lines().includes(next!), on.notices.length], [false, 2]);
});

test('the key that deletes a project asks nothing while it is held', async () => {
  const on = started();
  on.go(on.line.project);
  on.press('alt+shift+delete', true);
  on.press('delete', true);
  await on.settle();
  assert.deepEqual(asked, []);
  answer = false;
  on.press('alt+shift+delete');
  await on.settle();
  assert.deepEqual(asked, ['Delete Mine?']);
  // The question has the keyboard now, where the same key is of the project that is open.
  on.elsewhere('dialog');
  assert.equal(on.press('alt+shift+delete', true), 'project.remove');
  await on.settle();
  assert.deepEqual(asked, ['Delete Mine?']);
});

test('Deleted… lists what the keys and the menus deleted, the last first, and Put back puts one back and says where it is', async () => {
  const on = started();
  const was = on.everything();
  answer = true;
  for (const line of [on.line.adder, on.line.file, on.line.lastPart, on.line.project]) {
    on.go(line);
    on.press('delete');
    await on.settle();
  }
  assert.equal(on.app.commands.get('deleted.list')!.name, 'Deleted…');
  on.app.run('deleted.list');
  const [deleted, putBack] = (globalThis as unknown as { deletedShown: [Deleted, (id: string) => string] }).deletedShown;
  assert.deepEqual(deleted.list().map((one) => [one.name, one.what, one.waits !== null]), [['Mine', 'Project with one part', false], ['More', 'Part', true], ['sum.s', 'Assembly file', true], ['adder.py', 'Program', false]]);
  const open = [on.places.part.id, on.bench.chosen];
  // The list says beside its Close what is answered here, and a notice would lie over its buttons.
  const notices = on.notices.map((one) => one.text);
  const [mine, more] = deleted.list();
  assert.equal(putBack(more!.id), more!.waits, 'what is not back is answered too');
  assert.match(putBack(mine!.id), /^Mine is back in the workspace /);
  assert.match(putBack(mine!.id), /^That is not in the list any more/);
  for (let n = 0; deleted.list().length; n++) (assert.ok(n < 3), putBack(deleted.list()[0]!.id));
  assert.deepEqual(on.notices.map((one) => one.text), notices, 'no Put back from the list adds a notice');
  assert.equal(on.everything(), was);
  assert.deepEqual([on.places.part.id, on.bench.chosen], open, 'and what is open stays open');
});

test('Undo of a move from the menu leaves the thing where it is once the part it came from was deleted, and says so', async () => {
  const on = started();
  const said: string[] = [];
  const stop = undoSaid.add((one) => said.push(one));
  const [part] = on.mine.parts;
  on.places.goTo(part!.id);
  const id = on.line.file.split(':')[2]!;
  const move = [...on.app.menus.get('component')!.items(on.line.file)].find((one) => 'id' in one && one.id === 'move') as unknown as { items: { label: string; run: () => void }[] };
  move.items.find((one) => one.label === 'More')!.run();
  const undo = on.notices.at(-1)!.action!.run;
  on.menu(on.line.part, 'remove');
  await on.settle();
  undo();
  stop();
  assert.deepEqual(said, ['The part Notes is not there any more, so what came from it stays where it is.']);
  const there = () => on.treeOf(on.places.partOf(on.more.id)!);
  assert.deepEqual([there().get(id)?.name, there().words(id)], ['sum.s', '# sum']);
  on.app.run('deleted.list');
  const [deleted, putBack] = (globalThis as unknown as { deletedShown: [Deleted, (id: string) => string] }).deletedShown;
  putBack(deleted.list()[0]!.id);
  assert.deepEqual([on.treeOf(on.places.partOf(part!.id)!).get(id), there().get(id)?.name], [null, 'sum.s']);
});

test('Undo puts a thing back in its own part, also where another part was gone to since', async () => {
  const on = started();
  on.go(on.line.file);
  on.press('delete');
  await on.settle();
  on.places.goTo(on.more.id);
  on.places.goTo('loops');
  on.notices.at(-1)!.action!.run();
  await on.settle();
  assert.ok(on.lines().includes(on.line.file));
  assert.equal(on.at(), on.line.file);
});
