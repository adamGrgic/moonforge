import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import { tileIn } from './draw.ts';
import type { HallFile } from './file.ts';
import { hallProblems } from './file.ts';
import { hallKey } from './keys.ts';
import type { Box } from './lay.ts';
import { layHall } from './lay.ts';
import { hallModel, SHIFT } from './model.ts';
import { GAP, meets, noteBy, noteFor, Picked } from './note.ts';
import { ENDS, pressedSaid } from './says.ts';
import { HallPlayer, PER_SECOND, SPEEDS } from './shift.ts';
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

test('whatever is pressed, its note is seen whole and never over it, or not at all where its box is out of sight, at both sizes, with Ask and without, wherever the floor and its pane are scrolled', () => {
  let [cut, gone] = [0, 0];
  for (const file of [CAR, PIPE, LONGEST])
    for (const { at, over, room, pane, boxes } of placesOf(file)) {
      if (over) cut += 1;
      for (const { what, box, said } of boxes) {
        if (box.y < pane.y || box.y + box.h > pane.y + pane.h) continue;
        const note = noteFor(box, sizeOf(said), room, pane);
        const seen = Math.min(box.x + box.w, room.x + room.w) - Math.max(box.x, room.x);
        assert.equal(note === null, seen < 1, `${what} of ${at}: ${seen} of it is seen across`);
        if (!note) {
          gone += 1;
          continue;
        }
        assert.ok(inside(note, pane), `${what} of ${at}: its note is cut, at ${JSON.stringify(note)}`);
        assert.ok(!meets(note, box), `${what} of ${at}: its note is over it`);
      }
    }
  assert.ok(cut > 0 && gone > 0, 'some of these floors are cut, and some boxes scrolled out of them');
});

test('where the whole floor is in sight the note of a box stands next to it, over the floor and nothing else', () => {
  for (const file of [CAR, PIPE])
    for (const { at, room, pane, boxes, whole } of placesOf(file)) {
      if (!whole) continue;
      for (const { what, box, said } of boxes) {
        // One that is cut has its note within the edge it is cut at.
        if (box.x < room.x || box.x + box.w > room.x + room.w) continue;
        const note = noteFor(box, sizeOf(said), room, pane)!;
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
          const note = noteFor(box, sizeOf(said), room, pane, other.box)!;
          assert.ok(inside(note, pane) && !meets(note, box), `${what} of ${at}`);
          assert.ok(!meets(note, other.box), `${what} of ${at}: its note is over ${other.what}, which has the keyboard`);
        }
    }
});

test('a pane with no room for the note has it under the box', () => {
  // Its size is measured where it last stood, and where that was is nothing to where it goes.
  const [box, size] = [{ x: 100, y: 40, w: 60, h: 60 }, { x: 7, y: 7, w: 200, h: 120 }];
  const roomy: Box = { x: 0, y: 0, w: 600, h: 600 };
  assert.deepEqual(noteBy(box, size, roomy, roomy), { x: 30, y: 100 + GAP, w: 200, h: 120 });
  const small: Box = { x: 0, y: 0, w: 220, h: 130 };
  assert.deepEqual(noteBy(box, size, small, small), { x: 20, y: 100 + GAP, w: 200, h: 120 });
});

test('a note goes out of sight with its box, at either side and past either end of the pane, and one partly in sight keeps its note', () => {
  const [floor, pane, size] = [{ x: 20, y: 50, w: 540, h: 360 }, { x: 0, y: 0, w: 580, h: 600 }, { w: 200, h: 120 }];
  const at = (x: number, y = 200) => noteFor({ x, y, w: 60, h: 60 }, size, floor, pane);
  for (const [x, what] of [[20, 'whole at the left'], [250, 'whole in the middle'], [500, 'whole at the right'], [-10, 'half at the left'], [530, 'half at the right'], [-39, 'a pixel at the left'], [559, 'a pixel at the right']] as const) {
    const note = at(x);
    assert.ok(note && inside(note, floor), `${what}: ${JSON.stringify(note)}`);
    assert.ok(!meets(note, { x, y: 200, w: 60, h: 60 }), what);
  }
  for (const x of [-40, -39.5, -400, 560, 559.5, 900]) assert.equal(at(x), null, `at ${x} nothing of the box is seen`);
  // The pane is scrolled past the floor.
  const past = (down: number) => noteFor({ x: 250, y: 200 + down, w: 60, h: 60 }, size, { ...floor, y: floor.y + down }, pane);
  assert.deepEqual([past(-260), past(400)], [null, null]);
  assert.ok(past(-230) && past(370));
});

/** What is marked, and whether its note is open. */
const marked = ({ role, step, place, noted }: Picked) => ({ role, step, place, noted });

test('a lesson that opens the hall marks its machine and opens no note, also where one was open', () => {
  const picked = new Picked();
  let told = 0;
  picked.listen(() => (told += 1));
  picked.show('inspect', 'inspect.rule');
  assert.deepEqual(marked(picked), { role: 'inspect', step: 'inspect.rule', place: null, noted: false });
  picked.press('place', 'weld');
  picked.show('inspect', 'inspect.rule');
  assert.deepEqual(marked(picked), { role: 'inspect', step: 'inspect.rule', place: null, noted: false });
  assert.equal(told, 3, 'and whoever draws it is told each time');
});

test('a press opens the note of a box, also of one that is marked and has none, and a press on one whose note is open puts both away', () => {
  const picked = new Picked();
  picked.show('inspect', 'inspect.rule');
  picked.press('role', 'inspect');
  assert.deepEqual(marked(picked), { role: 'inspect', step: 'inspect.rule', place: null, noted: true }, 'its steps stay as the lesson showed them');
  picked.press('role', 'inspect');
  assert.deepEqual(marked(picked), { role: null, step: null, place: null, noted: false });
  picked.press('place', 'weld');
  assert.deepEqual(marked(picked), { role: null, step: null, place: 'weld', noted: true });
  picked.press('role', 'inspect');
  assert.deepEqual(marked(picked), { role: 'inspect', step: null, place: null, noted: true }, 'another box has the note then');
  picked.press('place', 'weld');
  picked.press('place', 'weld');
  assert.deepEqual(marked(picked), { role: null, step: null, place: null, noted: false });
});

test('Esc puts away the note, then the mark, and then is for whoever else hears it', () => {
  const picked = new Picked();
  const player = {} as HallPlayer;
  const esc = () => hallKey({ key: 'Escape' }, player, () => picked.away());
  assert.equal(esc(), false);
  picked.press('place', 'weld');
  assert.equal(esc(), true);
  assert.deepEqual(marked(picked), { role: null, step: null, place: 'weld', noted: false });
  assert.equal(esc(), true);
  assert.deepEqual(marked(picked), { role: null, step: null, place: null, noted: false });
  assert.equal(esc(), false);
  picked.show('inspect', 'inspect.rule');
  assert.deepEqual([esc(), picked.role, esc()], [true, null, false], 'with no note the mark goes at once');
});

test('as the shift begins to play an open note goes and its mark stays, by the button or a key; one opened as it plays stays until the next play', () => {
  const app = { frames: { keepGoing: () => () => {}, invalidate: () => {} } } as unknown as MoonGlass;
  const player = new HallPlayer(app, hallModel(CAR, ROLES, [], {}), { 'work orders an hour': 60, 'fault rate': 0.1, product: 'Estate' }, 1, SHIFT, PER_SECOND, SPEEDS);
  const picked = new Picked();
  let before = 0;
  const leave = picked.follow(player, () => {
    assert.equal(picked.noted, true, 'it is told while the note is there');
    before += 1;
  });
  const space = () => assert.equal(hallKey({ key: ' ' }, player), true);
  picked.press('place', 'weld');
  player.step();
  assert.equal(picked.noted, true, 'a minute gone on by hand is no play');
  space();
  assert.equal(player.playing(), true);
  assert.deepEqual([picked.place, picked.noted, before], ['weld', false, 1]);
  picked.press('place', 'weld');
  player.setSpeed(8);
  player.step();
  assert.equal(picked.noted, true, 'the person asked for it');
  player.play(false);
  assert.equal(picked.noted, true, 'a pause puts nothing away');
  player.play(true);
  assert.deepEqual([picked.place, picked.noted, before], ['weld', false, 2]);
  player.play(false);
  // From the end of the shift, a play begins as well.
  player.seek(SHIFT);
  picked.press('role', 'inspect');
  player.play(true);
  assert.deepEqual([player.playing(), picked.role, picked.noted], [true, 'inspect', false]);
  player.play(false);
  leave();
  picked.press('role', 'inspect');
  player.play(true);
  assert.equal(picked.noted, true, 'and a hall that is closed hears no more');
});

test('no sheet of the app draws the keyboard’s line in the kit’s ring, which is transparent in the looks that glow', () => {
  const src = new URL('../', import.meta.url);
  const sheets = (readdirSync(src, { recursive: true }) as string[]).filter((one) => one.endsWith('.css'));
  assert.ok(sheets.length >= 3);
  for (const one of sheets) assert.doesNotMatch(readFileSync(new URL(one, src), 'utf8'), /--mg-focus-ring/, one);
});
