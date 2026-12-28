import { test } from 'node:test';
import assert from 'node:assert/strict';
import { floorOf, glides, MARK_PATHS, movingOf, SHAPE_PATHS, TILE, tileIn, typeAt, WAITING } from './draw.ts';
import type { HallFile } from './file.ts';
import { MARKS, SHAPES } from './file.ts';
import { layHall, MOST } from './lay.ts';
import type { Order, Shift } from './model.ts';
import { hallModel, SHIFT } from './model.ts';
import type { Result } from './results.ts';
import { AGAIN, LATER } from './says.ts';
import { CAR, JUDGE, PIPE, READ, READINGS, ROLES, SORTED, works } from './small.ts';

const HALL = layHall(CAR, ROLES, works().now()!.projects);
const now = works().now()!;
const order = (number: number, more: Partial<Order> = {}): Order => ({ number, reading: 'right', asked: false, faulty: false, called: false, held: false, ...more });
const empty = hallModel(CAR, ROLES, [], {}).init({ 'work orders an hour': 60, 'fault rate': 0.1, product: 'Estate' }, 1);
const at = (state: Partial<Shift>, lit: string[] = []) => movingOf(HALL, now, { lit }, { ...empty, ...state });

test('a shift played whole draws every mark within the hall, and those on the line on its hairline', () => {
  const results: Record<string, Result> = { 'orders.read': READINGS, 'inspect.judge': SORTED };
  for (const lit of [[], Object.keys(results)]) {
    const model = hallModel(CAR, ROLES, lit, lit.length ? results : {});
    let state = model.init({ 'work orders an hour': 120, 'fault rate': 0.2, product: 'Van' }, 3);
    for (let n = 0; n < SHIFT; n += 1) {
      state = model.step(state);
      const { all, more } = movingOf(HALL, now, { lit }, state);
      assert.equal(all.length + more, state.desk.length + state.line.length + state.gate.length);
      assert.equal(new Set(all.map((one) => one.key)).size, all.length, 'each is one mark');
      for (const { x, y } of all) assert.ok(x > 0 && x < HALL.wide && y > 0 && y < HALL.high, `${x}, ${y}`);
      assert.equal(all.filter((one) => one.y === HALL.line.y).length, state.line.length + state.gate.length);
    }
  }
});

test('the orders that wait are drawn as far as there is room, and the rest are counted', () => {
  const { all, more } = at({ desk: Array.from({ length: 300 }, (_, k) => order(k + 1)) });
  assert.deepEqual([all.length, more], [WAITING, 300 - WAITING]);
});

test('what was misread is marked on the line in its own way, and one a person put right is not', () => {
  const { all } = at({ line: [{ ...order(1, { reading: 'wrong' }), minutes: 3 }, { ...order(2, { reading: 'unlisted' }), minutes: 2 }, { ...order(3, { reading: 'wrong', asked: true }), minutes: 1 }, { ...order(4), minutes: 0 }] });
  assert.deepEqual(new Map(all.map((one) => [one.key, one.misread])), new Map([[4, null], [3, null], [2, 'unlisted'], [1, 'wrong']] as const));
});

/** Whether a mark stands in a box of the hall, across. */
const stands = ({ x }: { x: number }, box: { x: number; w: number }) => x > box.x && x < box.x + box.w;
const { machine: GATE } = HALL.areas.find((one) => one.id === 'inspect')!;

test('a car that is called or held back has its mark at the gate, all others are at Out, and a fault that left is shown only once it is counted', () => {
  const gate = [order(1, { called: true }), order(2, { called: true, held: true }), order(3, { faulty: true }), order(4)];
  const ticks = (lit: string[]) => new Map(at({ gate }, lit).all.map((one) => [one.key, one.tick]));
  assert.deepEqual(ticks(['inspect.judge']), new Map([[1, 'called'], [2, 'held'], [3, null], [4, null]] as const));
  assert.deepEqual(ticks(['inspect.known']).get(3), null, 'known alone counts none that left');
  assert.equal(ticks(['inspect.known', 'inspect.score']).get(3), 'left');
  const { all } = at({ gate });
  assert.deepEqual(all.filter((one) => stands(one, GATE)).map((one) => one.key), [1, 2]);
  assert.deepEqual(all.filter((one) => stands(one, HALL.dock)).map((one) => one.key), [3, 4]);
});

test('after both lessons, on seed 1, each car the rule calls is marked at the gate in the minute the words say so, and none at Out', () => {
  const results: Record<string, Result> = { 'orders.read': READINGS, 'inspect.judge': SORTED };
  const model = hallModel(CAR, ROLES, Object.keys(results), results);
  let state = model.init({ 'work orders an hour': 60, 'fault rate': 0.1, product: 'Hatchback' }, 1);
  let called = 0;
  for (let n = 0; n < SHIFT; n += 1) {
    state = model.step(state);
    const marked = movingOf(HALL, now, { lit: Object.keys(results) }, state).all.filter((one) => one.tick === 'called');
    assert.equal(marked.length, state.gate.filter((one) => one.called).length);
    for (const one of marked) assert.ok(stands(one, GATE), `minute ${state.minute}: at ${one.x}`);
    called += marked.length;
  }
  assert.ok(called > 20 && called === state.counts.called);
});

test('there is a floor in a pane of any width: smaller while its names can be read, and as small as that where it is to scroll', () => {
  // What is left beside the index of a window 1440 and 1280 wide, with Ask open and without.
  assert.deepEqual([701, 541, 1081, 921].map((width) => tileIn(width, 2000, HALL.high)), [10.75, TILE.least, 16, 14]);
  assert.equal(tileIn(MOST.wide * TILE.least, HALL.high * TILE.least, HALL.high), TILE.least);
  assert.equal(tileIn(100, 100, HALL.high), TILE.least);
  assert.equal(tileIn(4000, 4000, HALL.high), TILE.most);
  for (let width = 100; width < 2000; width += 1) assert.ok(typeAt(tileIn(width, 2000, HALL.high)) >= 11, `names at ${width}`);
});

test('marks glide one step on alone, and with reduced motion they jump', () => {
  assert.deepEqual([glides(4, 5, false), glides(4, 5, true), glides(5, 4, false), glides(4, 40, false), glides(null, 1, false)], [true, false, false, false, false]);
});

/** The classes a step's or an area's things are drawn by, and the words of the hall. */
const drawnIn = (all: ReturnType<typeof floorOf>) => ({
  machine: (id: string) => all.find((one) => one.at['data-area'] === id)!.at.class,
  step: (id: string) => all.filter((one) => one.at['data-step'] === id).map((one) => one.at.class),
  words: all.flatMap((one) => (one.text === undefined ? [] : [one.text])),
});

test('a machine with no step lit is a dashed outline with its name faint, and an area not in this version an outline that says so', () => {
  const all = floorOf(HALL, now, 12, null);
  const { machine, words } = drawnIn(all);
  assert.deepEqual([machine('orders'), machine('inspect')], ['hall-machine is-dark', 'hall-machine is-dark']);
  for (const id of ['arm', 'compute', 'assistant']) assert.equal(machine(id), 'hall-machine is-later');
  assert.equal(words.filter((one) => one === LATER).length, 3);
  assert.equal(all.find((one) => one.text === CAR.areas['orders']!.name)!.at.class, 'hall-name is-faint');
  assert.ok(!all.some((one) => /hall-(fitting|pip)/.test(String(one.at.class))));
});

test('a step lit has its fitting and a pip in the area’s tint, one to be measured again both in outline and says so, and the next one is marked', () => {
  const one = works();
  one.finishes(READ, READINGS);
  const lit = floorOf(HALL, one.now()!, 12, 'inspect.judge');
  assert.deepEqual(drawnIn(lit).step('orders.read'), ['hall-fitting', 'hall-pip']);
  assert.equal(lit.find((each) => each.at.class === 'hall-pip')!.at['data-tint'], CAR.areas['orders']!.tint);
  assert.equal(drawnIn(lit).machine('orders'), 'hall-machine');
  assert.deepEqual(drawnIn(lit).step('inspect.judge'), ['hall-next']);
  assert.ok(!drawnIn(lit).words.includes(AGAIN));
  one.writes(READ, 'a = 2');
  const again = drawnIn(floorOf(HALL, one.now()!, 12, null));
  assert.deepEqual(again.step('orders.read'), ['hall-fitting is-again', 'hall-pip is-again']);
  assert.ok(again.words.includes(AGAIN));
});

test('every name of the file is in the hall as words, and all of it lies within its walls', () => {
  for (const t of [TILE.least, 10.75, 12, 17, 22]) {
    const all = floorOf(HALL, now, t, 'orders.read');
    const words = all.flatMap((one) => one.text ?? []).join(' ');
    for (const { name } of [...CAR.line, ...CAR.materials, ...Object.values(CAR.areas)]) assert.ok(words.replace(/- /g, '').includes(name), name);
    for (const { tag, at: one } of all) {
      if (tag === 'path') continue;
      const [x, y] = [Number(one.x), Number(one.y)];
      assert.ok(x >= 0 && y >= 0 && x + Number(one.width ?? 0) <= HALL.wide * t && y + Number(one.height ?? 0) <= HALL.high * t);
    }
  }
});

/** A factory whose stations and gate have the longest names a file may have, of one word or of several. */
const long = (name: string): HallFile => ({ ...CAR, line: CAR.line.map((one) => ({ ...one, name })), areas: { ...CAR.areas, inspect: { ...CAR.areas['inspect']!, name } } });

test('no name of a station touches the gate, its name or its sign, at any tile, in either factory and with the longest names there may be', () => {
  for (const file of [CAR, PIPE, ...['Abcdefghijklmnopqrstuvwx', 'Final assembly of it all', 'Mmmmmmmmmmm mmmmmmmmmmmm'].map(long)]) {
    const here = works([JUDGE], file).now()!;
    const hall = layHall(file, ROLES, here.projects);
    const { machine, name } = hall.areas.find((one) => one.id === 'inspect')!;
    for (let t = TILE.least; t <= TILE.most; t += 0.25) {
      const [type, all] = [typeAt(t), floorOf(hall, here, t, null)];
      // As large as letters can be: as wide as they are high, and with room for what hangs under a line and stands over it.
      const wordsAt = (lines: readonly string[]) => all.filter((one) => one.tag === 'text' && lines.includes(one.text!)).map((one) => ({ y: Number(one.at.y) - type, foot: Number(one.at.y) + 0.3 * type }));
      const gate = [machine.y * t - 3, ...wordsAt(name.lines).filter((one) => one.y > machine.y * t).map((one) => one.y)];
      const names = hall.stations.flatMap((one) => wordsAt(one.name.lines)).filter((one) => one.y < machine.y * t);
      assert.ok(names.length >= file.line.length);
      for (const { foot } of names) assert.ok(foot + 2 < Math.min(...gate), `${file.name}, ${name.lines.join(' ')} at a tile of ${t}: a name ends at ${foot}, and the gate begins at ${Math.min(...gate)}`);
    }
  }
});

test('what is written under a machine stands clear of the line round it as it is pressed, and within the hall, at any tile', () => {
  // The line of a box that is pressed and has the keyboard reaches four pixels out of it (hall.css). The highest letters are 0.8 of their type.
  for (const file of [CAR, PIPE, long('Abcdefghijklmnopqrstuvwx')]) {
    const here = works([JUDGE], file).now()!;
    const hall = layHall(file, ROLES, here.projects);
    for (let t = TILE.least; t <= TILE.most; t += 0.25) {
      const all = floorOf(hall, here, t, null).filter((one) => one.tag === 'text');
      for (const { id, machine, name, note } of hall.areas) {
        if (name.box.y < machine.y) continue;
        for (const box of [name.box, note]) {
          const under = all.filter((one) => Number(one.at.x) === Math.round(box.x * t) && Number(one.at.y) > machine.y * t);
          assert.ok(under.length > 0);
          for (const one of under) {
            assert.ok(Number(one.at.y) - 0.8 * typeAt(t) > (machine.y + machine.h) * t + 4, `${file.name}, ${id} at a tile of ${t}: "${one.text}"`);
            assert.ok(Number(one.at.y) + 0.3 * typeAt(t) <= hall.high * t, `"${one.text}" is within the hall`);
          }
        }
      }
    }
  }
});

test('every shape and mark a file may have can be drawn', () => {
  assert.deepEqual([Object.keys(SHAPE_PATHS).sort(), Object.keys(MARK_PATHS).sort()], [[...SHAPES].sort(), [...MARKS].sort()]);
});
