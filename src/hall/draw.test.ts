import { test } from 'node:test';
import assert from 'node:assert/strict';
import { floorOf, glides, MARK_PATHS, movingOf, SHAPE_PATHS, TILE, tileIn, WAITING } from './draw.ts';
import { MARKS, SHAPES } from './file.ts';
import { layHall, MOST } from './lay.ts';
import type { Order, Shift } from './model.ts';
import { hallModel, SHIFT } from './model.ts';
import type { Result } from './results.ts';
import { AGAIN, LATER } from './says.ts';
import { CAR, READ, READINGS, ROLES, SORTED, works } from './small.ts';

const HALL = layHall(CAR, ROLES, works().now()!.projects);
const now = works().now()!;
const order = (number: number, more: Partial<Order> = {}): Order => ({ number, reading: 'right', asked: false, faulty: false, called: false, held: false, ...more });
const empty = hallModel(CAR, ROLES, [], {}).init({ 'orders an hour': 60, 'fault rate': 0.1, product: 'Estate' }, 1);
const at = (state: Partial<Shift>, lit: string[] = []) => movingOf(HALL, now, { lit }, { ...empty, ...state });

test('a shift played whole draws every mark within the hall, and those on the line on its hairline', () => {
  const results: Record<string, Result> = { 'orders.read': READINGS, 'inspect.judge': SORTED };
  for (const lit of [[], Object.keys(results)]) {
    const model = hallModel(CAR, ROLES, lit, lit.length ? results : {});
    let state = model.init({ 'orders an hour': 120, 'fault rate': 0.2, product: 'Van' }, 3);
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

test('a car that is called leaves with its mark, one held back stays at the gate, and a fault that left is shown only once it is counted', () => {
  const gate = [order(1, { called: true }), order(2, { called: true, held: true }), order(3, { faulty: true }), order(4)];
  const ticks = (lit: string[]) => new Map(at({ gate }, lit).all.map((one) => [one.key, one.tick]));
  assert.deepEqual(ticks(['inspect.judge']), new Map([[2, 'held'], [1, 'called'], [3, null], [4, null]] as const));
  assert.deepEqual(ticks(['inspect.known']).get(3), null, 'known alone counts none that left');
  assert.equal(ticks(['inspect.known', 'inspect.score']).get(3), 'left');
  const [held] = at({ gate }).all;
  const { machine } = HALL.areas.find((one) => one.id === 'inspect')!;
  assert.ok(held!.x > machine.x && held!.x < machine.x + machine.w);
});

test('a tile is twelve pixels at the least, and a pane with less room draws no hall', () => {
  assert.equal(tileIn(MOST.wide * TILE.least, HALL.high * TILE.least, HALL.high), TILE.least);
  assert.equal(tileIn(MOST.wide * TILE.least - 1, 2000, HALL.high), null);
  assert.equal(tileIn(4000, 4000, HALL.high), TILE.most);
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
  for (const t of [12, 17, 22]) {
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

test('every shape and mark a file may have can be drawn', () => {
  assert.deepEqual([Object.keys(SHAPE_PATHS).sort(), Object.keys(MARK_PATHS).sort()], [[...SHAPES].sort(), [...MARKS].sort()]);
});
