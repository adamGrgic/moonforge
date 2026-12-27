import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MoonGlass } from '../../moonglass/src/core/app.ts';
import { dock, group } from '../../moonglass/src/core/dock.ts';
import { openPlaces } from './placesmenu.ts';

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
  assert.deepEqual(menus.open?.at, { x: 390 - 240 - 8, y: 32 });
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
