import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Role, Roles } from './file.ts';
import type { Box, Hall, LaidFile, LaidProject, Name, RoleId } from './lay.ts';
import { inBox, layHall, MOST, NOTE, ROLE_IDS as ROLES } from './lay.ts';

const four = (...ids: string[]): Role => ({ is: 'A role.', steps: Object.fromEntries(ids.map((id) => [id, { is: 'A step.' }])) });
const roles = {
  roles: 1,
  orders: four('read', 'check', 'unsure', 'sheet'),
  inspect: four('known', 'score', 'judge', 'gate'),
  arm: four('reward', 'try', 'explore', 'learned'),
  compute: four('count', 'batch', 'small', 'share'),
  assistant: four('tools', 'handbook', 'guard', 'ask'),
} satisfies Roles;
const projects = ROLES.map((role): LaidProject => ({ id: `p-${role}`, name: role, role }));
const mine = (count: number, name = 'My own project'): LaidProject[] => Array.from({ length: count }, (_, i) => ({ id: `own${i}`, name: `${name} ${i + 1}` }));

/** Names of 24 letters, the most a file may have: of one word, and of words that take the most lines. */
const LONG = ['Abcdefghijklmnopqrstuvwx', 'A bcdefghijklmnopqr stuv', 'Abcdefgh ijklmnop qrstuv', 'Abcdefghijklmnopq rstuvw', 'Ab cdefghijklmnopqrstu v'];
const SHORT = ['Press', 'Oven'];
const factory = (stations: number, materials: number, at: number, names: readonly string[]): LaidFile => {
  const name = (i: number) => names[i % names.length]!;
  const area = (i: number) => ({ name: name(i) });
  return {
    materials: Array.from({ length: materials }, (_, i) => ({ id: `m${i}`, name: name(i) })),
    line: Array.from({ length: stations }, (_, i) => ({ id: `s${i}`, name: name(i) })),
    areas: { orders: area(0), inspect: area(1), arm: { ...area(2), at: `s${at}` }, compute: area(3), assistant: area(4) },
  };
};
const smallest = factory(2, 1, 0, ['A']);
const largest = factory(8, 6, 0, LONG);

/** Everything that stands in a hall, by what it is. */
const things = (hall: Hall): [string, Box][] => [
  ['the entrance', hall.entrance],
  ['the dock', hall.dock],
  ['the orders that wait', hall.desk],
  ...hall.materials.flatMap((one): [string, Box][] => [[`the mark of ${one.id}`, one.mark], [`the name of ${one.id}`, one.name.box]]),
  ...hall.stations.flatMap((one): [string, Box][] => [[one.id, one.box], [`the name of ${one.id}`, one.name.box]]),
  ...hall.areas.flatMap((one): [string, Box][] => [[one.id, one.machine], [`the name of ${one.id}`, one.name.box], [`what is said of ${one.id}`, one.note]]),
  ...hall.own.flatMap((one): [string, Box][] => [...one.benches.map((box, i): [string, Box] => [`bench ${i} of ${one.id}`, box]), [`the name of ${one.id}`, one.name.box]]),
  ...(hall.more ? [['how many more there are', hall.more.box] as [string, Box]] : []),
];
const meet = (one: Box, other: Box) => one.x < other.x + other.w && other.x < one.x + one.w && one.y < other.y + other.h && other.y < one.y + one.h;
const within = (one: Box, other: Box) => one.x >= other.x && one.y >= other.y && one.x + one.w <= other.x + other.w && one.y + one.h <= other.y + other.h;
/** A name as it was, from its lines. */
const joined = (name: Name) => name.lines.reduce((said, line) => (said.endsWith('-') ? said.slice(0, -1) + line : `${said} ${line}`));

/** Holds a hall to all that is true of every one. */
function whole(hall: Hall, file: LaidFile, said: string): void {
  assert.ok(hall.wide <= MOST.wide && hall.high <= MOST.high, `${said}: ${hall.wide} by ${hall.high} tiles`);
  // A free tile all round, for the walls.
  const floor = { x: 1, y: 1, w: hall.wide - 2, h: hall.high - 2 };
  const all = things(hall);
  for (const [i, [what, box]] of all.entries()) {
    assert.ok(Object.values(box).every(Number.isInteger) && box.w > 0 && box.h > 0, `${said}: ${what} is on whole tiles`);
    assert.ok(within(box, floor), `${said}: ${what} is outside, at ${JSON.stringify(box)}`);
    for (const [other, there] of all.slice(i + 1)) assert.ok(!meet(box, there), `${said}: ${what} is over ${other}`);
  }

  const names = [...hall.materials, ...hall.stations, ...hall.areas, ...hall.own].map((one) => one.name);
  for (const { box, lines } of [...names, ...(hall.more ? [hall.more] : [])]) {
    assert.equal(lines.length, box.h, `${said}: a row for each line of ${lines}`);
    for (const line of lines) assert.ok([...line].length * 0.6 <= box.w + 1e-9, `${said}: "${line}" has no room in ${box.w} tiles`);
  }
  const written = [...hall.materials, ...hall.stations, ...hall.areas].map((one) => joined(one.name));
  assert.deepEqual(written, [...file.materials, ...file.line, ...ROLES.map((id) => file.areas[id]!)].map((one) => one.name), `${said}: every name of the file is written whole`);

  const run: Box = { x: hall.line.from, y: hall.line.y - 1, w: hall.line.to - hall.line.from, h: 2 };
  assert.deepEqual(all.filter(([, box]) => meet(box, run)).map(([what]) => what).sort(), [...hall.stations.map((one) => one.id), 'inspect'].sort(), `${said}: only the stations and the gate stand on the line`);
  for (const { id, box, name } of hall.stations) {
    const middle = box.x + box.w / 2;
    assert.ok(middle > name.box.x && middle < name.box.x + name.box.w, `${said}: the name of ${id} is over it`);
    const up: Box = { x: middle - 0.1, y: name.box.y + name.box.h, w: 0.2, h: box.y - name.box.y - name.box.h };
    for (const [what, there] of all) assert.ok(!meet(up, there), `${said}: the hairline from ${id} to its name crosses ${what}`);
  }

  for (const { id, machine, steps, note } of hall.areas) {
    for (const words of ['Measure again', 'Comes in a later version']) assert.ok(words.length <= NOTE && inBox(words, note).length <= note.h, `${said}: "${words}" has room by ${id}`);
    assert.deepEqual(steps.map((one) => one.id), Object.keys(roles[id].steps), `${said}: every step of ${id}, in the order of the lessons`);
    for (const [i, one] of steps.entries()) {
      assert.ok(one.box.w > 0 && within(one.box, machine), `${said}: ${id}.${one.id} is in its machine`);
      for (const other of steps.slice(i + 1)) assert.ok(!meet(one.box, other.box), `${said}: ${id}.${one.id} is over ${other.id}`);
    }
  }
}
const area = (hall: Hall, id: RoleId) => hall.areas.find((one) => one.id === id)!;
const across = (one: Box, other: Box) => one.x < other.x + other.w && other.x < one.x + one.w;

test('the smallest factory a file may have is laid out whole', () => whole(layHall(smallest, roles, projects), smallest, 'the smallest'));

test('the largest factory a file may have, every name of 24 letters, is laid out whole', () => whole(layHall(largest, roles, projects), largest, 'the largest'));

test('every number of stations, with few materials or many, the arm at any station and names short or long, is laid out whole, with a person\'s own projects and without', () => {
  for (let stations = 2; stations <= 8; stations += 1)
    for (const materials of [1, 5, 6])
      for (let at = 0; at < stations; at += 1)
        for (const names of [SHORT, LONG, ...LONG.map((one) => [one]), [...SHORT, ...LONG]])
          for (const own of [0, 4, 40]) {
            const file = factory(stations, materials, at, names);
            whole(layHall(file, roles, [...projects, ...mine(own)]), file, `${stations} stations, ${materials} materials, the arm at ${at}, "${names[0]}", ${own} own`);
          }
});

test('the line runs from the entrance at the left to the dock at the right, through the stations in their order and the gate last', () => {
  for (const file of [smallest, largest]) {
    const hall = layHall(file, roles, projects);
    const along = [hall.entrance, ...hall.stations.map((one) => one.box), area(hall, 'inspect').machine, hall.dock];
    assert.deepEqual(hall.stations.map((one) => one.id), file.line.map((one) => one.id));
    for (const [i, one] of along.entries()) {
      assert.equal(one.y + one.h / 2, hall.line.y, 'the line goes through the middle of each');
      if (i) assert.ok(along[i - 1]!.x + along[i - 1]!.w < one.x, 'each is to the right of the one before, with the line seen between');
    }
    assert.deepEqual([hall.line.from, hall.line.to], [hall.entrance.x + hall.entrance.w, hall.dock.x]);
  }
});

test('the line passes between the fittings of the gate, and over none', () => {
  const hall = layHall(largest, roles, projects);
  const run = { x: 0, y: hall.line.y - 1, w: hall.wide, h: 2 };
  for (const one of area(hall, 'inspect').steps) assert.ok(!meet(one.box, run), one.id);
});

test('the Order office is over the entrance, and the Compute room stands along the top wall', () => {
  for (const file of [smallest, largest]) {
    const hall = layHall(file, roles, projects);
    const [office, room] = [area(hall, 'orders'), area(hall, 'compute')];
    assert.ok(across(office.machine, hall.entrance) && office.machine.y + office.machine.h <= hall.entrance.y);
    assert.equal(room.name.box.y, 1);
    assert.equal(room.machine.x + room.machine.w, hall.wide - 1);
    assert.ok(room.machine.w > hall.wide / 2);
  }
});

test('the arm stands under its station, whichever that is, and the Floor assistant beside the line', () => {
  for (let stations = 2; stations <= 8; stations += 1)
    for (let at = 0; at < stations; at += 1) {
      const hall = layHall(factory(stations, 6, at, LONG), roles, projects);
      const { box } = hall.stations[at]!;
      const [arm, assistant] = [area(hall, 'arm').machine, area(hall, 'assistant').machine];
      const said = `station ${at + 1} of ${stations}`;
      assert.ok(across(arm, box), `${said}: the arm is under it`);
      for (const one of [arm, assistant]) assert.equal(one.y - (box.y + box.h), 1, `${said}: one free row from the line's machines`);
    }
});

test('under each area below the line, what is said of it and its name begin at one left edge, and in every one at one height', () => {
  for (let stations = 2; stations <= 8; stations += 1)
    for (let at = 0; at < stations; at += 1)
      for (const names of [SHORT, LONG, ['Windscreen robot', 'Floor assistant']]) {
        const hall = layHall(factory(stations, 6, at, names), roles, projects);
        const [arm, assistant] = [area(hall, 'arm'), area(hall, 'assistant')];
        const said = `station ${at + 1} of ${stations}, "${names[0]}"`;
        for (const { machine, note, name } of [arm, assistant]) {
          assert.equal(note.x, name.box.x, said);
          assert.ok(note.x <= machine.x && note.x + note.w > machine.x, `${said}: it is under its machine`);
        }
        assert.deepEqual([arm.note.y, arm.name.box.y], [assistant.note.y, assistant.name.box.y], said);
      }
});

test('what comes in is listed at the left, below the entrance, unless the arm works there', () => {
  assert.ok(layHall(factory(4, 3, 3, SHORT), roles, projects).materials.every((one) => one.mark.x === 1));
  assert.ok(layHall(factory(4, 3, 0, SHORT), roles, projects).materials.every((one) => one.mark.x > 1));
});

test('a project of the person\'s own is an area of plain benches at the end, in the order of the tree, wherever in the tree it stands', () => {
  const [first, second] = mine(2);
  const hall = layHall(largest, roles, [first!, ...projects, second!]);
  assert.deepEqual(hall.own.map((one) => one.id), [first!.id, second!.id]);
  assert.equal(hall.more, null);
  const rest = things({ ...hall, own: [], more: null });
  for (const { benches, name } of hall.own) {
    assert.ok(benches.length > 0);
    for (const box of [name.box, ...benches]) assert.ok(rest.every(([, one]) => one.y + one.h < box.y), 'all else is above it');
  }
});

test('a person\'s own project moves nothing of the factory, and makes the hall no higher than it has to be', () => {
  const [without, with3, with4] = [0, 3, 4].map((count) => layHall(largest, roles, [...projects, ...mine(count)])) as [Hall, Hall, Hall];
  assert.deepEqual({ ...with3, own: [], high: 0 }, { ...without, high: 0 });
  assert.ok(without.high < with3.high && with3.high < with4.high);
});

test('more projects of a person\'s own than there is room for are counted in the last place', () => {
  for (const file of [smallest, largest]) {
    const { length: room } = layHall(file, roles, mine(1000)).own;
    assert.ok(room >= 5, `there is room for ${room}`);
    const full = layHall(file, roles, mine(room + 1));
    assert.deepEqual([full.own.length, full.more], [room + 1, null]);
    const over = layHall(file, roles, mine(room + 2));
    assert.deepEqual([over.own.length, over.more?.lines], [room, ['And 2 more projects']]);
  }
});

test('a name a person gave their own project is cut where it is longer than its place, and says so', () => {
  const [own] = layHall(largest, roles, [{ id: 'own', name: 'Everything I tried on a rainy Sunday in November' }]).own;
  assert.deepEqual(own!.name.lines, ['Everything I tried on a rainy Su…']);
});

test('the names of the stations stand on one level where each has room beside the others, and on two where not', () => {
  const levels = (file: LaidFile) => new Set(layHall(file, roles, projects).stations.map((one) => one.name.box.y)).size;
  assert.equal(levels(factory(4, 2, 3, ['Stamping press', 'Body welding', 'Paint shop', 'Final assembly'])), 1);
  assert.equal(levels(largest), 2);
});

test('the names of one level all begin at one height, those of one line and those of more', () => {
  const mixed = factory(8, 2, 3, ['Saw', 'Forming rolls', 'Long seam welding line', 'Coating bath', 'End threading and facing', 'Coupling station by hand']);
  for (const file of [mixed, factory(6, 1, 0, ['Saw', 'Saw', ...LONG])]) {
    const { stations } = layHall(file, roles, projects);
    assert.ok(new Set(stations.map((one) => one.name.lines.length)).size > 1, 'some are longer than others');
    for (const level of [0, 1]) assert.equal(new Set(stations.filter((_, i) => i % 2 === level).map((one) => one.name.box.y)).size, 1, `level ${level}`);
  }
});

test('a free row is between the names of the stations and the gate, whatever they are called', () => {
  for (let stations = 2; stations <= 8; stations += 1)
    for (const names of [SHORT, LONG, ...LONG.map((one) => [one])]) {
      const hall = layHall(factory(stations, 2, 0, names), roles, projects);
      for (const { name } of hall.stations) assert.ok(name.box.y + name.box.h < area(hall, 'inspect').machine.y, `${stations} stations, "${name.lines.join(' ')}"`);
    }
});

test('the same file, roles and tree are laid out the same, and none of the three is changed', () => {
  const given = structuredClone({ largest, roles, tree: [...projects, ...mine(9)] });
  const was = structuredClone(given);
  assert.deepEqual(layHall(given.largest, given.roles, given.tree), layHall(was.largest, was.roles, was.tree));
  assert.deepEqual(given, was);
});
