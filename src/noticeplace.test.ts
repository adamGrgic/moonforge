import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Box, Place, Seen } from './noticeplace.ts';
import { CLEAR, CORNER, following, placed } from './noticeplace.ts';

const text = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

/** So many notices, one over the other, each of two lines. */
const notices = (many: number) => ({ width: 380, height: many * 64 + (many - 1) * 8 });
const WINDOWS = [{ width: 1280, height: 720 }, { width: 780, height: 720 }];
/** Ask's box at the foot of its column, which is at the right of the window: `lines` of words, and what stands under and over them. */
const askBox = (window: Seen['window'], lines = 1, wide = 400): Box => ({ left: window.width - wide, right: window.width, bottom: window.height - 14, top: window.height - 14 - 70 - lines * 20 });
const seen = (over: Partial<Seen>): Seen => ({ window: WINDOWS[0]!, stack: notices(1), ask: null, writing: null, buttons: [], ...over });
const lies = ({ window, stack }: Seen, { right, bottom }: Place): Box => ({ left: window.width - right - stack.width, right: window.width - right, top: window.height - bottom - stack.height, bottom: window.height - bottom });
const covers = (one: Box, other: Box) => one.left < other.right && one.right > other.left && one.top < other.bottom && one.bottom > other.top;

test('with Ask in sight the notices end above its box, 8 pixels clear of it or more, one of them and four, in a wide window and a small one', () => {
  for (const window of WINDOWS)
    for (const many of [1, 4]) {
      const now = seen({ window, stack: notices(many), ask: askBox(window) });
      const at = lies(now, placed(now));
      assert.ok(at.bottom <= now.ask!.top - CLEAR, `${window.width} wide, ${many}: they end at ${at.bottom}, and the box begins at ${now.ask!.top}`);
      assert.ok(at.top >= 0, `${window.width} wide, ${many}: they begin at ${at.top}`);
      assert.equal(placed(now).right, CORNER.right, 'they stay at the right');
    }
});

test('a box that stands between two pixels is cleared by 8 all the same', () => {
  const window = WINDOWS[0]!;
  const now = seen({ ask: { ...askBox(window), top: 611.37 } });
  assert.ok(lies(now, placed(now)).bottom <= 611.37 - CLEAR);
});

test('they go up with Ask’s box as it grows from one line to eight, down with it again, and to the corner once Ask is closed', () => {
  const window = WINDOWS[1]!;
  let now = seen({ window, ask: askBox(window, 1) });
  let at: Place | null = null;
  const tell = following(() => now, (place) => (at = place));
  tell('notice');
  const first = at!.bottom;
  for (let lines = 2; lines <= 8; lines++) {
    const was: number = at!.bottom;
    now = { ...now, ask: askBox(window, lines) };
    tell('box');
    assert.equal(at!.bottom, was + 20, `${lines} lines`);
  }
  now = { ...now, ask: askBox(window, 1) };
  tell('box');
  assert.equal(at!.bottom, first);
  now = { ...now, ask: null };
  tell('box');
  assert.deepEqual(at, CORNER);
});

test('with Ask out of sight they cover none of a cell in the corner that the keyboard is in, and are in the corner with it elsewhere', () => {
  for (const window of WINDOWS)
    for (const many of [1, 4]) {
      const cell = { left: 220, right: window.width - 20, top: 420, bottom: 700 };
      const now = seen({ window, stack: notices(many), writing: cell });
      const at = lies(now, placed(now));
      assert.equal(covers(at, cell), false, `${window.width} wide, ${many}`);
      assert.ok(at.top >= 0);
      assert.deepEqual(placed({ ...now, writing: null }), CORNER);
      assert.deepEqual(placed({ ...now, writing: { left: 220, right: 700, top: 60, bottom: 200 } }), CORNER, 'a box that is not in the corner is no reason to move');
    }
});

test('with no room above a box they stand at its left where there is room, and else at the top right', () => {
  const tall = seen({ writing: { left: 700, right: 1270, top: 50, bottom: 710 } });
  assert.equal(covers(lies(tall, placed(tall)), tall.writing!), false);
  const all = seen({ window: WINDOWS[1]!, writing: { left: 10, right: 770, top: 40, bottom: 710 } });
  const at = lies(all, placed(all));
  assert.deepEqual([at.right, at.top], [780 - CORNER.right, CORNER.bottom]);
});

test('no place has them begin above the top of the window, nor before its left side, whatever is written in and however many there are', () => {
  for (const window of [...WINDOWS, { width: 400, height: 500 }])
    for (const many of [1, 2, 3, 4])
      for (let top = 0; top < window.height; top += 15)
        for (const left of [0, 200, window.width - 380, window.width - 100])
          for (const which of ['ask', 'writing'] as const) {
            const now = seen({ window, stack: notices(many), [which]: { left, right: window.width, top, bottom: window.height } });
            const at = lies(now, placed(now));
            assert.ok(at.top >= 0 && at.left >= 0, `${which} from ${left}, ${top} in ${window.width} by ${window.height}, ${many}: ${JSON.stringify(at)}`);
          }
});

test('above a box they do not cover the whole of a Run or a Check button of the cell before it', () => {
  const cell = { left: 220, right: 1260, top: 500, bottom: 700 };
  const run = { left: 1000, right: 1060, top: 450, bottom: 476 };
  const now = seen({ writing: cell, buttons: [run] });
  const at = lies(now, placed(now));
  assert.ok(at.bottom <= run.top, 'they stand above the button');
  const half = { ...run, left: 860, right: 920 };
  assert.equal(lies(now, placed({ ...now, buttons: [half] })).bottom, cell.top - CLEAR, 'one that can still be seen and pressed is let be');
});

test('with Ask in sight they cover neither its box nor a cell beside it that is written in', () => {
  const window = WINDOWS[1]!;
  const now = seen({ window, ask: askBox(window, 1, 380), writing: { left: 20, right: 392, top: 400, bottom: 600 } });
  const at = lies(now, placed(now));
  assert.equal(covers(at, now.ask!), false);
  assert.equal(covers(at, now.writing!), false);
});

test('they move as the keyboard goes into a box they cover, and not as it goes elsewhere, nor for a notice more that covers nothing', () => {
  const cell = { left: 220, right: 1260, top: 500, bottom: 700 };
  let now: Seen | null = seen({});
  const stood: Place[] = [];
  const tell = following(() => now, (place) => void stood.push(place));
  tell('notice');
  now = seen({ writing: { ...cell, right: 600 } });
  tell('keyboard');
  assert.deepEqual(stood, [CORNER], 'a box they do not cover');
  now = seen({ writing: cell });
  tell('keyboard');
  assert.equal(stood.length, 2);
  // To the notice’s own Undo, say: it does not go from under the pointer that presses it.
  now = seen({});
  tell('keyboard');
  now = seen({ stack: notices(2) });
  tell('notice');
  assert.equal(stood.length, 2);
  // Once the last has gone, the next stands in the corner again.
  now = null;
  tell('notice');
  now = seen({});
  tell('notice');
  assert.deepEqual(stood.slice(2), [CORNER]);
});

test('the page sets the kit’s two variables and no other, listens to no key, and starts it once', () => {
  const source = text('./noticeplace.ts');
  assert.deepEqual([...new Set(source.match(/--mg-[a-z-]+/g))].sort(), ['--mg-toasts-bottom', '--mg-toasts-right']);
  assert.doesNotMatch(source, /'(keydown|keyup|keypress|input|beforeinput)'/);
  assert.equal(text('./main.tsx').match(/^noticesStandClear\(\);/gm)?.length, 1);
});

test('Tidy names and New lessons stand over the notices while they are open, and give them back however they are closed', () => {
  for (const view of ['./tidyview.tsx', './newlessonsview.tsx']) {
    assert.match(text(view), /const front = noticesBehind\(document\.documentElement\);/, view);
    assert.match(text(view), /if \(over\) return;\n {6}over = true;\n {6}front\(\);/, view);
    assert.match(text(view), /onClose=\{\(\) => answer\(null\)\}/, `${view}: Esc, as the kit says it`);
  }
});
