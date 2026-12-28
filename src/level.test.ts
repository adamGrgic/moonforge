import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { dock, group } from '../../moonglass/src/core/dock.ts';
import { transportCommands } from '../../moonglass/src/core/transport.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Act } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { changesOn } from './changing.ts';
import { drivesOn } from './driving.ts';
import { info } from './info.ts';
import type { Found } from './level.ts';
import { commandsIn, keysIn, levelDoc, levelOf, menuBarIn, menusIn, MENUS, tabLinesIn, unlevel } from './level.ts';
import { makesOn } from './making.ts';
import type { Part } from './places.ts';
import { keptIn, Places, treeIn } from './places.ts';
import { actsOn } from './seen.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
// The app's own commands, added in main.tsx and in the parts it puts together.
const MAIN = ['./main.tsx', './placecommands.ts', './pagechrome.ts', './opening.ts', './pagetabs.tsx', './pageindex.ts'].map(read).join('\n');
const PLAYED = read('./played.tsx');
const KIT = ['../../moonglass/src/templates/kit.tsx', '../../moonglass/src/preact/palette.tsx', '../../moonglass/src/preact/shortcuts.tsx'].map(read).join('\n');

/** Every act the agent has, made as the app makes them, with hands that do nothing. */
function actsNow(): Act[] {
  const held = new Map<string, string>();
  const kept: Kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const places = new Places(kept);
  const bench = new Bench(keptIn(kept, places.part.id), places.part.begins);
  const treeOf = (part: Part) => (part.id === places.part.id ? bench.tree : treeIn(kept, part));
  const no = () => Promise.resolve(false);
  return [
    ...actsOn(bench, { open: () => {}, go: () => {}, panels: info.panels }),
    ...makesOn({ places, treeOf, made: () => {} }),
    ...changesOn({ places, treeOf, bench, ask: { sure: no, change: no }, undone: () => {}, made: () => {}, tidy: () => Promise.resolve(null) }),
    ...drivesOn({ bench, check: () => Promise.resolve(), run: () => false, simulation: () => null, open: () => {} }),
  ];
}

/** Every command a person has in Moonforge, found where it is added: the app's own, the play bars', the kit's frame and each panel's. */
function commandsNow(): Found[] {
  const keys = keysIn(MAIN + PLAYED);
  const found = new Map<string, Found>();
  const add = (one: Found) => found.has(one.id) || found.set(one.id, { ...one, keys: keys.get(one.id) ?? one.keys });
  for (const one of commandsIn(MAIN, 'main.tsx')) add(one);
  // The play bar's, of the code worked on, as the app adds them, and the simulation's by name.
  const frame = new MoonGlass(dock(group('only', ['lesson'])));
  const before = new Set(frame.commands.list().map((one) => one.id));
  transportCommands(frame, { playing: () => false, play: () => {}, step: () => {}, back: () => {}, speeds: [1], speed: () => 1, setSpeed: () => {}, listen: () => () => {} }, 'transport');
  for (const one of frame.commands.list()) if (!before.has(one.id)) add({ id: one.id, name: one.name, keys: [], from: 'moonglass transport' });
  for (const [, id, name] of PLAYED.matchAll(/add\('(\w+)', '([^']+)'/g)) add({ id: `sim.${id}`, name: name!, keys: [], from: 'played.tsx' });
  // Each panel's, as the kit adds them for each, and the kit's own.
  for (const one of commandsIn(KIT, 'moonglass kit')) {
    if (one.id === 'panel.*' || one.id === 'view.open.*') for (const { id, title } of info.panels) add({ id: one.id.replace('*', id), name: `${one.id === 'panel.*' ? 'Show or hide' : 'Open view:'} ${title}`, keys: [], from: 'moonglass kit' });
    else add(one);
  }
  for (const one of frame.commands.list()) if (before.has(one.id)) add({ id: one.id, name: one.name, keys: [], from: 'moonglass frame' });
  // What the menu bar lists that is added elsewhere: the dialog's command, the look's.
  for (const id of menuBarIn(MAIN)) add({ id, name: '', keys: [], from: 'main.tsx menu bar' });
  return [...found.values()];
}

test('every command a person has in Moonforge has an act for the agent, or says why it has none', () => {
  const found = commandsNow();
  assert.ok(found.length > 80, `only ${found.length} commands were found: the way they are added has changed, and commandsNow with it`);
  for (const id of ['new.lesson', 'lab.check', 'lab.hint', 'program.run', 'transport.play', 'sim.again', 'names.tidy', 'panel.lesson', 'tabs.next', 'dialog.settings']) assert.ok(found.some((one) => one.id === id), `${id} is found`);
  assert.deepEqual(unlevel(found, [...menusIn(MAIN), ...tabLinesIn(MAIN)], actsNow()), []);
});

test('a command that is added with no act is caught, and so is a line that names an act there is not', () => {
  const said = unlevel([{ id: 'lab.wish', name: 'A wish', keys: [], from: 'main.tsx' }], ['wishes'], actsNow());
  assert.match(said[0]!, /The command lab.wish \(A wish\) has no act/);
  assert.match(said[1]!, /The menu wishes has no line/);
  assert.deepEqual(unlevel([], [], actsNow().filter((one) => one.name !== 'write')).filter((one) => /act=write,/.test(one)).length > 0, true);
});

test('what changes, runs and plays has an act, and only how it looks, where it lies and the frame’s own ways about it have none', () => {
  const found = commandsNow();
  const none = found.filter((one) => { const level = levelOf(one.id); return level && 'not' in level; }).map((one) => one.id);
  for (const id of none) assert.match(id, /^(see\.|sky\.|motion\.|look\.|dialog\.|layout\.|palette\.|help\.|nav\.|tabs\.(next|previous|close)$|panel\.(fold|ask)$|view\.open\.ask$|panes\.|place\.|workspace\.next$|peek\.|board\.|places\.open$|projects\.search$|ask\.(open|shown|switch|disconnect)$|pack\.(install|remove)$)/, `${id} has no act`);
  assert.ok(MENUS.commands, 'the recipe’s commands are written by the agent into the recipe');
});

test('docs/acts.md is what the commands and the acts say now', () => {
  const doc = levelDoc(commandsNow(), actsNow());
  const at = new URL('../docs/acts.md', import.meta.url);
  if (process.env.WRITE_ACTS) writeFileSync(at, doc);
  assert.equal(readFileSync(at, 'utf8'), doc, 'run WRITE_ACTS=1 node --test src/level.test.ts to write it again');
});
