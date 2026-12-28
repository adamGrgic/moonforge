import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { dock, group } from '../../moonglass/src/core/dock.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { Places } from './places.ts';
import { hintOf, openPlaces } from './placesmenu.ts';

/** The app's own menus, with the workspaces' and another. */
function menusNow(): MoonGlass['menus'] {
  const { menus } = new MoonGlass(dock(group('only', ['lesson'])));
  for (const id of ['places', 'gear']) menus.add({ id, title: id, items: () => [{ id: 'one', label: 'One', run: () => {} }] });
  return menus;
}
/** A button of the menu, seen or hidden, by where it stands. */
const button = (seen: boolean, left: number, bottom = 30) => ({ checkVisibility: () => seen, getBoundingClientRect: () => (seen ? { left, bottom } : { left: 0, bottom: 0 }) }) as unknown as HTMLElement;
/** Something that has the keyboard, such as a cell typed in. */
const cell = () => ({}) as HTMLElement;

test('the menu of the workspaces opens under the one of its two buttons that is seen', () => {
  for (const [buttons, x] of [[[button(false, 10), button(true, 500)], 500], [[button(true, 10), button(false, 500)], 10]] as const) {
    const menus = menusNow();
    openPlaces(menus, buttons, null, 1400);
    assert.equal(menus.open?.id, 'places');
    assert.deepEqual(menus.open?.at, { x, y: 32 });
    assert.equal(menus.open?.from, buttons.find((one) => one.checkVisibility()), 'with nothing else to go back to, the keyboard goes to the button that is seen');
  }
});

test('where neither button is seen, and where there is none, the menu opens all the same', () => {
  for (const buttons of [[button(false, 10), button(false, 500)], []]) {
    const menus = menusNow();
    openPlaces(menus, buttons, null, 1400);
    assert.equal(menus.open?.id, 'places');
    assert.deepEqual(menus.open?.at, { x: 8, y: 8 });
  }
});

test('the keyboard goes into the menu, and back to what had it', () => {
  const menus = menusNow();
  const held = cell();
  openPlaces(menus, [button(false, 10), button(true, 500)], held, 1400);
  assert.equal(menus.open?.byKeys, true);
  assert.equal(menus.open?.from, held);
});

test('in a narrow window the menu is moved left, so that all of it is in the window', () => {
  const menus = menusNow();
  openPlaces(menus, [button(false, 10), button(true, 300)], null, 390);
  assert.deepEqual(menus.open?.at, { x: 390 - 360 - 8, y: 32 });
});

test('opened near the right edge, the menu ends inside the window at the widest the kit draws it', () => {
  const menus = menusNow();
  openPlaces(menus, [button(true, 1200)], null, 1280);
  assert.deepEqual(menus.open?.at, { x: 1280 - 360 - 8, y: 32 });
});

test('pressed again it opens no second menu, and over another menu it takes its place and its way back', () => {
  const menus = menusNow();
  const held = cell();
  menus.show('gear', { x: 0, y: 0 }, null, true, { from: held });
  openPlaces(menus, [button(true, 10)], cell(), 1400);
  assert.equal(menus.open?.id, 'places');
  assert.equal(menus.open?.from, held);
  const was = menus.open;
  openPlaces(menus, [button(true, 10)], cell(), 1400);
  assert.equal(menus.open, was);
});

test('the command hands over every button of the menu that is drawn, and presses none by itself', () => {
  const commands = readFileSync(new URL('./placecommands.ts', import.meta.url), 'utf8');
  assert.match(commands, /id: 'places\.open', name: 'Workspaces', run: \(\) => openPlaces\(app\.menus, document\.querySelectorAll<HTMLElement>\('\.mf-places button'\)/);
});

/** What is said under a workspace's name, of its projects' names. */
const said = (name: string, ...projects: string[]) => hintOf({ name, projects: projects.map((one) => ({ name: one })) }).hint;
const many = (count: number) => Array.from({ length: count }, (_, at) => `Course ${at + 1}`);

test('a workspace says the names of its projects, in their order', () => {
  assert.equal(said('Computing', 'What a computer is'), 'What a computer is');
  assert.equal(said('Factory', 'Work orders', 'Inspection'), 'Work orders, Inspection');
  assert.equal(said('Factory', 'Inspection', 'Work orders'), 'Inspection, Work orders');
});

test('of many projects it says the first few and how many more, and the count has its room', () => {
  assert.equal(said('Learning', 'Assembly', 'GPUs', 'Data structures and algorithms', ...many(20)), 'Assembly, GPUs and 21 more');
  assert.equal(said('Learning', 'Data structures and algorithms', 'GPUs', ...many(20)), 'Data structures and algorithms and 21 more');
  for (let count = 1; count <= 120; count++) {
    const line = said('Learning', ...many(count))!;
    const more = Number(/ and (\d+) more$/.exec(line)?.[1] ?? 0);
    const named = line.replace(/ and \d+ more$/, '').split(', ');
    assert.deepEqual(named, many(count).slice(0, named.length), 'the first ones, each whole');
    assert.equal(named.length + more, count, `the count is right for ${count}`);
    assert.ok(line.length <= 44, line);
  }
});

test('where the first name leaves no room for the count, the count stands before it, and the name is whole', () => {
  const long = 'Everything a person may want to know of machines';
  assert.equal(said('Learning', long, 'GPUs', 'Assembly'), `3 projects: ${long}`);
  assert.equal(said('Learning', long), long, 'alone it has nothing to count');
  assert.equal(said('Learning', 'Learning', long, 'GPUs'), `3 projects: ${long}`, 'the count is of all the workspace holds');
});

test('a project called as its workspace is not said again, and with nothing else there is no second line', () => {
  assert.deepEqual(hintOf({ name: 'Factory', projects: [{ name: 'Factory' }] }), {});
  assert.deepEqual(hintOf({ name: 'Factory', projects: [{ name: '1 · factory' }] }), {});
  assert.deepEqual(hintOf({ name: 'Factory', projects: [] }), {});
  assert.equal(said('Factory', 'Factory', 'Inspection'), 'Inspection');
});

test('a name is said as it is kept, without the number in front', () => {
  assert.equal(said('School', '1 · Work orders', '2 · myOwn_notes (draft)'), 'Work orders, myOwn_notes (draft)');
});

test('the line follows a new project, a rename, a move and a deletion', () => {
  const held = new Map<string, string>();
  const kept: Kept = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const places = new Places(kept);
  const one = places.addWorkspace('One').id;
  const other = places.addWorkspace('Other').id;
  const now = (id: string) => hintOf(places.workspaces.find((each) => each.id === id)!).hint;
  places.goWorkspace(one);
  places.renameProject('Work orders');
  const second = places.addProject('Inspection').id;
  assert.equal(now(one), 'Work orders, Inspection');
  places.renameProject('Checks', second);
  assert.equal(now(one), 'Work orders, Checks');
  places.goWorkspace(other);
  places.renameProject('Notes');
  places.moveProject(second, other);
  assert.deepEqual([now(one), now(other)], ['Work orders', 'Notes, Checks']);
  places.removeProject(second);
  assert.equal(now(other), 'Notes');
});

test('each workspace in the menu has that line, and nothing else that lists workspaces has', () => {
  const commands = readFileSync(new URL('./placecommands.ts', import.meta.url), 'utf8');
  assert.match(commands, /\.\.\.places\.workspaces\.map\(\(\{ id, name, projects \}\) => \(\{ id: `w-\$\{id\}`, label: name, \.\.\.hintOf\(\{ name, projects \}\),/);
  assert.equal(commands.match(/hintOf\(/g)?.length, 1);
});
