import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { tileIn } from './draw.ts';
import type { HallFile } from './file.ts';
import { hallProblems } from './file.ts';
import type { Box } from './lay.ts';
import { layHall } from './lay.ts';
import { GAP, meets, noteBy, seenFor } from './note.ts';
import { ENDS, pressedSaid } from './says.ts';
import { CAR, JUDGE, PIPE, ROLES, works } from './small.ts';

/** The longest line a file allows: eight stations, and every name and sentence as long as it may be. */
const [NAME, DOES] = ['Mmmmmmmmmmm mmmmmmmmmmmm', 'does what it does again and again until all that comes to it is done to the end.'];
const LONGEST: HallFile = {
  ...CAR,
  line: Array.from({ length: 8 }, (_, k) => ({ ...CAR.line[k % CAR.line.length]!, id: k ? `s${k}` : 'fit', name: NAME, does: DOES })),
  areas: Object.fromEntries(Object.entries(CAR.areas).map(([id, one]) => [id, { ...one, name: NAME, does: DOES }])),
};

/** The hall's pane in a window 1280 by 720 and 1440 by 900, without Ask and with it: how wide the floor's room is, as draw.test.ts has it, and
 *  about how high the pane is under the window's own bars. */
const PANES = [
  { at: '1280 by 720', wide: 921, high: 610 },
  { at: '1280 by 720 with Ask', wide: 541, high: 610 },
  { at: '1440 by 900', wide: 1081, high: 790 },
  { at: '1440 by 900 with Ask', wide: 701, high: 790 },
];

/** About as large as its words make a note, in the sheet's sizes: type of 14 pixels in lines of 21, a letter 7.2 wide on the whole, and up to
 *  25 pixels of each line left free where a word does not fit. */
function sizeOf({ name, says, steps }: { name: string; says: string; steps: boolean }): { w: number; h: number } {
  const lines = (words: string) => Math.ceil((words.length * 7.2) / (320 - 26 - 25));
  return { w: 320, h: 20 + 21 * (lines(name) + lines(says)) + (steps ? 36 : 0) };
}

/** All that can be pressed in a factory's hall, with what is said of each, in pixels of the floor. */
function boxesOf(file: HallFile, wide: number, high: number) {
  const now = works([JUDGE], file).now()!;
  const hall = layHall(file, ROLES, now.projects);
  const t = tileIn(wide, high * 0.6, hall.high);
  const px = ({ x, y, w, h }: Box): Box => ({ x: x * t, y: y * t, w: w * t, h: h * t });
  const line = [{ id: ENDS[0] as string, box: hall.entrance }, ...hall.stations, { id: ENDS[1] as string, box: hall.dock }];
  const all = [
    ...hall.areas.map(({ id, machine }) => ({ what: id as string, box: px(machine), said: pressedSaid(now, { role: id, place: null })! })),
    ...line.map(({ id, box }) => ({ what: id, box: px(box), said: pressedSaid(now, { role: null, place: id })! })),
  ];
  return { all, size: { w: hall.wide * t, h: hall.high * t } };
}
const inside = (one: Box, all: Box) => one.x >= all.x && one.y >= all.y && one.x + one.w <= all.x + all.w + 1e-9 && one.y + one.h <= all.y + all.h + 1e-9;

/** Every place of the floor in its pane: scrolled sideways to either end and to the middle, and the pane from its top to its end. */
function* placesOf(file: HallFile) {
  for (const { at, wide, high } of PANES) {
    const { all, size } = boxesOf(file, wide, high);
    const pane: Box = { x: 280, y: 90, w: wide + 40, h: high };
    const over = Math.max(0, size.w - wide);
    for (const scrolled of over ? [0, over / 2, over] : [0])
      for (let down = -Math.ceil(size.h); down < high; down += 15) {
        const room: Box = { x: pane.x + 20, y: pane.y + down, w: wide, h: size.h };
        const left = room.x + (over ? -scrolled : (wide - size.w) / 2);
        const boxes = all.map((one) => ({ ...one, box: { ...one.box, x: one.box.x + left, y: one.box.y + room.y } }));
        yield { at: `${file.name}, ${at}, scrolled ${scrolled} across, the floor ${down} down`, over, room, pane, boxes, whole: down >= 0 && down + size.h <= high };
      }
  }
}

test('the longest line these tests use is of a factory a file may have', () => {
  assert.deepEqual(hallProblems(JSON.stringify(LONGEST), ROLES), []);
});

test('whatever is pressed, its note is seen whole and never over it, at both sizes, with Ask and without, wherever the floor and its pane are scrolled', () => {
  let cut = 0;
  for (const file of [CAR, PIPE, LONGEST])
    for (const { at, over, room, pane, boxes } of placesOf(file)) {
      if (over) cut += 1;
      for (const { what, box, said } of boxes) {
        if (box.y < pane.y || box.y + box.h > pane.y + pane.h) continue;
        const note = noteBy(box, sizeOf(said), ...seenFor(box, room, pane));
        assert.ok(inside(note, pane), `${what} of ${at}: its note is cut, at ${JSON.stringify(note)}`);
        assert.ok(!meets(note, box), `${what} of ${at}: its note is over it`);
      }
    }
  assert.ok(cut > 0, 'some of these floors are cut');
});

test('where the whole floor is in sight the note of a box stands next to it, over the floor and nothing else', () => {
  for (const file of [CAR, PIPE])
    for (const { at, room, pane, boxes, whole } of placesOf(file)) {
      if (!whole) continue;
      for (const { what, box, said } of boxes) {
        // One that is scrolled out of sight sideways has its note at that edge.
        if (box.x < room.x || box.x + box.w > room.x + room.w) continue;
        const note = noteBy(box, sizeOf(said), ...seenFor(box, room, pane));
        assert.ok(inside(note, room), `${what} of ${at}: ${JSON.stringify(note)}`);
        assert.ok(meets(note, { x: box.x - GAP - 1, y: box.y - GAP - 1, w: box.w + 2 * GAP + 2, h: box.h + 2 * GAP + 2 }), `${what} of ${at}: its note is beside it`);
      }
    }
});

test('a box that the keyboard goes to is not hidden by the note of the one that was pressed', () => {
  for (const file of [CAR, PIPE, LONGEST])
    for (const { at, room, pane, boxes, whole } of placesOf(file)) {
      if (!whole) continue;
      const seen = boxes.filter(({ box }) => box.x >= room.x && box.x + box.w <= room.x + room.w);
      for (const { what, box, said } of seen)
        for (const other of seen) {
          if (other.what === what) continue;
          const note = noteBy(box, sizeOf(said), ...seenFor(box, room, pane), other.box);
          assert.ok(inside(note, pane) && !meets(note, box), `${what} of ${at}`);
          assert.ok(!meets(note, other.box), `${what} of ${at}: its note is over ${other.what}, which has the keyboard`);
        }
    }
});

test('a pane with no room for the note has it under the box, and a box the pane was scrolled past keeps its note beside it', () => {
  // Its size is measured where it last stood, and where that was is nothing to where it goes.
  const [box, size] = [{ x: 100, y: 40, w: 60, h: 60 }, { x: 7, y: 7, w: 200, h: 120 }];
  const roomy: Box = { x: 0, y: 0, w: 600, h: 600 };
  assert.deepEqual(noteBy(box, size, roomy, roomy), { x: 30, y: 100 + GAP, w: 200, h: 120 });
  const small: Box = { x: 0, y: 0, w: 220, h: 130 };
  assert.deepEqual(noteBy(box, size, small, small), { x: 20, y: 100 + GAP, w: 200, h: 120 });
  const [floor, pane] = [{ x: 0, y: -500, w: 600, h: 300 }, { x: 0, y: 0, w: 640, h: 600 }];
  const gone = { ...box, y: -460 };
  assert.ok(inside(noteBy(gone, size, ...seenFor(gone, floor, pane)), floor));
});

test('no sheet of the app draws the keyboard’s line in the kit’s ring, which is transparent in the looks that glow', () => {
  const src = new URL('../', import.meta.url);
  const sheets = (readdirSync(src, { recursive: true }) as string[]).filter((one) => one.endsWith('.css'));
  assert.ok(sheets.length >= 3);
  for (const one of sheets) assert.doesNotMatch(readFileSync(new URL(one, src), 'utf8'), /--mg-focus-ring/, one);
});
