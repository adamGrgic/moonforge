import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { hallModel, SHIFT } from './model.ts';
import { hallKey } from './keys.ts';
import { LAST, PER_SECOND, Shifts, shiftsIn } from './shift.ts';
import { CAR, JUDGE, OTHER, PIPE, READ, READINGS, ROLES, SORTED, works } from './small.ts';

/** The app's frames, as moonglass has them: a task goes on being asked for as long as it says so, and nothing is drawn unless a frame
 *  was asked for. Each that is asked for is counted, and so is each request, whoever makes it. */
function page() {
  const tasks: (() => boolean)[] = [];
  const drawn: (() => void)[] = [];
  let [time, wanted] = [1000, false];
  const asked = { frames: 0, requests: 0 };
  const want = () => {
    if (!wanted) asked.frames += 1;
    wanted = true;
  };
  const frames = {
    keepGoing: (task: () => boolean) => void tasks.push(task),
    onFrame: (one: () => void) => (drawn.push(one), () => void drawn.splice(drawn.indexOf(one), 1)),
    invalidate: want,
  };
  mock.method(performance, 'now', () => time);
  mock.method(globalThis, 'fetch', () => ((asked.requests += 1), Promise.reject(new Error('Nothing is asked for here.'))));
  /** So many seconds pass, sixty frames to each where they are asked for. */
  const passes = (seconds: number) => {
    for (let n = 0; n < seconds * 60; n += 1) {
      time += 1000 / 60;
      if (!wanted) continue;
      wanted = false;
      if (tasks.map((one) => one()).some(Boolean)) want();
      for (const one of [...drawn]) one();
    }
  };
  return { app: { frames } as never, asked, tasks, passes };
}

function hall(all = works()) {
  const at = page();
  const shifts = new Shifts({ app: at.app, kept: all.kept, now: all.now });
  /** What a drawing that hears the player asks for: a frame, each time it is told of something new. */
  let told = 0;
  const watch = () => shifts.player!.listen(() => ((told += 1), (at.app as { frames: { invalidate(): void } }).frames.invalidate()));
  return { ...all, ...at, shifts, watch, told: () => told };
}
/** Holds that ten seconds pass with nothing done, each kind counted apart. */
function rests({ shifts, asked, passes }: ReturnType<typeof hall>, what: string): void {
  const was = { steps: shifts.steps, finished: shifts.finished, endings: shifts.endings, ...asked };
  passes(10);
  assert.equal(shifts.steps - was.steps, 0, `${what}: no step of the model`);
  assert.equal(asked.frames - was.frames, 0, `${what}: no frame asked for`);
  assert.equal(asked.requests - was.requests, 0, `${what}: no request`);
  assert.equal(shifts.finished - was.finished, 0, `${what}: no last shift worked out`);
  assert.equal(shifts.endings - was.endings, 0, `${what}: no shift on show worked out to its end`);
}

test('a hall that was never seen makes no player and works nothing out', () => {
  const all = hall();
  all.finishes(READ, READINGS);
  all.shifts.look();
  assert.deepEqual([all.shifts.player, all.shifts.last, all.tasks.length, all.shifts.finished], [null, null, 0, 0]);
  rests(all, 'never seen');
});

test('paused, hidden or behind another tab, ten seconds pass with no step, no frame asked for and no request', () => {
  const all = hall();
  all.finishes(READ, READINGS);
  all.shifts.look();
  all.shifts.see(true);
  const player = all.shifts.player!;
  all.watch();
  all.passes(1);
  assert.equal(player.playing(), false, 'a shift begins paused');
  rests(all, 'as it opens');
  player.play(true);
  all.passes(5);
  const at = player.at();
  assert.ok(Math.abs(at - 5 * PER_SECOND) <= 1, `${at} minutes went by in five seconds`);
  player.play(false);
  all.passes(0.1);
  rests(all, 'paused');
  // Behind another tab, hidden with the window or closed, each says it is out of sight.
  player.play(true);
  all.passes(1);
  all.shifts.see(false);
  all.passes(0.1);
  assert.equal(player.playing(), false);
  rests(all, 'out of sight');
  all.shifts.see(true);
  all.passes(0.1);
  rests(all, 'seen again, and paused still');
});

test('the transport bar says the minute, by the name it has all through the hall, and is sought and read as before', () => {
  const all = hall();
  all.shifts.look();
  all.shifts.see(true);
  const player = all.shifts.player!;
  const line = player.timeline!;
  assert.equal(line.label!(8), `Minute 8 of ${SHIFT}`);
  line.seek(120);
  assert.deepEqual([player.at(), line.at(), line.from(), line.to()], [120, 120, 0, SHIFT]);
  player.restart();
  assert.equal(line.at(), 0);
});

test('by the keys alone it plays, steps and pauses, and then rests', () => {
  const all = hall();
  all.shifts.look();
  all.shifts.see(true);
  all.watch();
  const player = all.shifts.player!;
  const press = (key: string) => hallKey({ key }, player);
  assert.equal(press(' '), true);
  all.passes(2);
  assert.ok(player.playing() && player.at() > 0);
  press(' ');
  const at = player.at();
  press('.');
  press('.');
  press(',');
  assert.equal(player.at(), at + 1);
  press('End');
  assert.equal(player.at(), SHIFT);
  press('Home');
  assert.deepEqual([player.at(), player.playing()], [0, false]);
  all.passes(0.1);
  rests(all, 'by the keys');
});

test('played to its end a shift stops by itself, and rests', () => {
  const all = hall();
  all.shifts.look();
  all.shifts.see(true);
  all.watch();
  all.shifts.player!.setSpeed(8);
  all.shifts.player!.play(true);
  all.passes(SHIFT / PER_SECOND / 8 + 1);
  assert.deepEqual([all.shifts.player!.at(), all.shifts.player!.playing(), all.shifts.steps], [SHIFT, false, SHIFT]);
  rests(all, 'at the end');
});

test('playing, whoever draws it is told once for each step, and not at each frame', () => {
  const all = hall();
  all.shifts.look();
  all.shifts.see(true);
  all.watch();
  all.shifts.player!.play(true);
  const [told, at] = [all.told(), all.shifts.player!.at()];
  all.passes(10);
  assert.equal(all.told() - told, all.shifts.player!.at() - at);
});

test('the first step built begins a shift beside one of a hall with nothing built, of the same seed, at its first minute and paused', () => {
  const all = hall();
  const { shifts } = all;
  shifts.look();
  shifts.see(true);
  assert.equal(shifts.last, null, 'there is none before the first');
  shifts.player!.setSeed(7);
  shifts.player!.setParam('work orders an hour', 90);
  shifts.player!.seek(100);
  shifts.player!.play(true);
  all.finishes(READ, READINGS);
  shifts.look();
  const player = shifts.player!;
  assert.deepEqual([player.at(), player.playing(), player.run.seed, player.run.params['work orders an hour']], [0, false, 7, 90]);
  assert.deepEqual([shifts.made!.lit, shifts.last!.made.lit, shifts.last!.made.seed], [['orders.read'], [], 7]);
});

test('the last shift is worked out to its end from its own seed, parameters and results, once for each change', () => {
  const all = hall();
  const { shifts } = all;
  all.finishes(READ, READINGS);
  shifts.look();
  shifts.see(true);
  shifts.player!.setSeed(5);
  assert.equal(shifts.finished, 1);
  all.writes(READ, 'a = 2');
  all.finishes(READ, OTHER);
  shifts.look();
  for (let n = 0; n < 5; n += 1) shifts.look();
  assert.equal(shifts.finished, 2);
  const model = hallModel(CAR, ROLES, ['orders.read'], { 'orders.read': READINGS });
  let state = model.init(shifts.player!.run.params, 5);
  for (let n = 0; n < SHIFT; n += 1) state = model.step(state);
  assert.deepEqual(shifts.last!.ended, model.measures(state));
});

test('what the shift on show comes to is known at its first minute, is what playing it comes to, and is worked out once for each change', () => {
  const all = hall();
  const { shifts } = all;
  shifts.look();
  assert.deepEqual([shifts.ended, shifts.endings], [null, 0], 'out of sight nothing is worked out');
  shifts.see(true);
  const player = shifts.player!;
  /** Held to the shift as it is played to its end, and put back to its first minute. */
  const holds = (times: number) => {
    assert.deepEqual([player.at(), shifts.endings], [0, times]);
    const { ended } = shifts;
    player.seek(SHIFT);
    assert.deepEqual(player.run.history.at(-1), ended);
    player.restart();
    assert.equal(shifts.endings, times, 'playing it works nothing out again');
  };
  holds(1);
  all.finishes(READ, READINGS);
  for (let n = 0; n < 5; n += 1) shifts.look();
  holds(2);
  let told = 0;
  shifts.listen(() => (told += 1));
  player.setSeed(5);
  holds(3);
  player.setParam('work orders an hour', 90);
  holds(4);
  assert.equal(told, 2, 'and whoever shows it is told of each');
});

test('the chart is handed a figure for each minute played, the first minute too', () => {
  const { shifts } = hall();
  shifts.look();
  shifts.see(true);
  const player = shifts.player!;
  for (const minute of [0, 1, 240, SHIFT, 100, 0]) {
    player.seek(minute);
    assert.equal(player.run.history.length, minute + 1, `at minute ${minute}`);
    assert.equal(player.run.history.at(-1)!['work orders waiting'], player.run.state.desk.length);
  }
});

test('a new shift goes into the player there is, so none leaves a task behind among the frames', () => {
  const all = hall();
  all.shifts.look();
  all.shifts.see(true);
  const player = all.shifts.player;
  for (let n = 0; n < 20; n += 1) {
    all.writes(READ, `a = ${n}`);
    all.finishes(READ, n % 2 ? OTHER : READINGS);
    all.shifts.look();
    all.shifts.see(n % 3 > 0);
  }
  assert.equal(all.shifts.player, player);
  assert.equal(all.tasks.length, 1);
});

test('while an answer is written again its step waits, and the shift it had stays the last, so the new answer is laid beside the old', () => {
  const all = hall();
  const { shifts } = all;
  all.finishes(READ, READINGS);
  shifts.look();
  shifts.see(true);
  all.writes(READ, 'a = 2');
  shifts.look();
  assert.deepEqual([shifts.waits, shifts.made!.results, shifts.last!.made.results], [true, {}, { 'orders.read': READINGS }]);
  shifts.player!.setSeed(9);
  all.writes(READ, 'a = 3');
  shifts.look();
  all.finishes(READ, OTHER);
  shifts.look();
  assert.deepEqual([shifts.waits, shifts.made!.results, shifts.last!.made.results], [false, { 'orders.read': OTHER }, { 'orders.read': READINGS }]);
  assert.deepEqual([shifts.made!.seed, shifts.last!.made.seed], [9, 1], 'each has the seed it was played with');
});

test('an answer put back as it was, or measured again to the very same, begins no other shift and keeps the last there was', () => {
  const all = hall();
  const { shifts } = all;
  all.finishes(READ, READINGS);
  shifts.look();
  shifts.see(true);
  const last = shifts.last!.made;
  all.writes(READ, 'a = 2');
  shifts.look();
  all.writes(READ, 'a = 1');
  shifts.look();
  assert.deepEqual([shifts.made!.results, shifts.last!.made], [{ 'orders.read': READINGS }, last]);
  shifts.player!.seek(50);
  all.writes(READ, 'a = 1 ');
  all.finishes(READ, { ...READINGS, first: { colour: 'Grey' } });
  shifts.look();
  assert.deepEqual([shifts.player!.at(), shifts.last!.made], [50, last], 'how order 1 was read is of the lesson, and changes no shift');
});

test('several steps measured one after the other begin one new shift, after the last of them', () => {
  const all = hall();
  const { shifts } = all;
  all.finishes(READ, READINGS);
  all.finishes(JUDGE, SORTED);
  shifts.look();
  shifts.see(true);
  all.writes(READ, 'a = 2');
  all.writes(JUDGE, 'a = 2');
  shifts.look();
  const { finished } = shifts;
  shifts.hold(true);
  all.finishes(READ, OTHER);
  shifts.look();
  assert.equal(shifts.waits, true);
  all.finishes(JUDGE, { ...SORTED, missed: 5 });
  shifts.look();
  shifts.hold(false);
  assert.deepEqual([shifts.made!.results, shifts.last!.made.results], [{ 'orders.read': OTHER, 'inspect.judge': { ...SORTED, missed: 5 } }, { 'orders.read': READINGS, 'inspect.judge': SORTED }]);
  assert.equal(shifts.finished, finished, 'the last shift is the one it was beside while they waited');
});

test('what changes while the hall is out of sight is worked out when it is seen, and is kept for another day', () => {
  const all = hall();
  all.shifts.look();
  all.shifts.see(true);
  all.shifts.see(false);
  all.finishes(READ, READINGS);
  all.shifts.look();
  assert.deepEqual([all.shifts.finished, all.shifts.last], [0, null]);
  all.shifts.see(true);
  assert.deepEqual([all.shifts.finished, all.shifts.player!.at()], [1, 0]);
  const again = new Shifts({ app: page().app, kept: all.kept, now: all.now });
  again.see(true);
  assert.deepEqual([again.made, again.last!.made, again.last!.ended], [all.shifts.made, all.shifts.last!.made, all.shifts.last!.ended]);
});

test('what was set of the orders an hour is kept over an update and in another factory, each under its own word for an order', () => {
  const all = hall();
  // As it was kept before a factory's own word stood in its name.
  all.kept.write(LAST, JSON.stringify({ v: 1, shift: { seed: 3, params: { 'orders an hour': 90, 'fault rate': 0.05, product: 'Van' }, lit: [], results: {}, of: 'x' }, last: null }));
  all.shifts.look();
  all.shifts.see(true);
  const player = all.shifts.player!;
  assert.deepEqual(player.run.params, { 'work orders an hour': 90, 'fault rate': 0.05, product: 'Van' });
  assert.equal(player.run.state.hourly, 90);
  player.setParam('work orders an hour', 120);
  all.on.factory = PIPE;
  all.shifts.look();
  assert.deepEqual(player.run.params, { 'site requests an hour': 120, 'fault rate': 0.05, product: 'Water main' });
});

test('what is kept of the shifts and cannot be read is nothing', () => {
  const good = { v: 1, shift: { seed: 1, params: {}, lit: ['orders.read'], results: { 'orders.read': READINGS }, of: 'x' }, last: null };
  assert.deepEqual(shiftsIn(JSON.stringify(good)), good);
  for (const bad of [null, '', '{', '[]', JSON.stringify({ ...good, v: 2 }), JSON.stringify({ ...good, last: {} }), JSON.stringify({ ...good, shift: { ...good.shift, lit: 'x' } }), JSON.stringify({ ...good, shift: { ...good.shift, results: { 'orders.read': { orders: 0 } } } })])
    assert.equal(shiftsIn(bad), null, String(bad));
  const all = hall();
  all.kept.write(LAST, '{');
  all.shifts.look();
  all.shifts.see(true);
  assert.deepEqual(all.shifts.made!.lit, []);
});
