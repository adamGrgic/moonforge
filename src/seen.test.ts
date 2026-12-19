import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocksOf } from './ask/helper.ts';
import { Bench } from './bench.ts';
import { LABS } from './labs.ts';
import { actsOn, screenOf, seenIn } from './seen.ts';

const bench = () => {
  const held = new Map<string, string>();
  return new Bench({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
};
const about = { open: ['Lesson', 'Assembly'], chosen: '', sliders: 'size 0.4', where: 'Project First steps.' };
const hands = (done: string[] = []) => ({ open: (id: string) => void done.push(`open ${id}`), lab: (id: string) => void done.push(`lab ${id}`), panels: [{ id: 'time', title: 'Over time' }] });
const act = (on: Bench, name: string, given: Record<string, unknown>, done: string[] = []) => {
  try {
    return actsOn(on, hands(done)).find((one) => one.name === name)!.run(given);
  } catch (error) {
    return (error as Error).message;
  }
};

test('the screen says the lab, the step, the line that runs next and every register, as they are', () => {
  const on = bench();
  on.transport.timeline!.seek(9, true);
  const said = screenOf(on, about);
  assert.match(said, /Add up with a loop/);
  assert.match(said, /Step 9 of 17\. The next step: t0 becomes 3 − 1 = 2\./);
  assert.match(said, /^ 5 > addi t0, t0, -1/m);
  assert.match(said, /\| t1 \| the sum so far \| 9 \| 12 \|/);
});

test('it says what is wrong in the code, what is selected and how an answer went', () => {
  const on = bench();
  on.write(LABS[0]!, 'ad t0, t0, t0');
  on.checkProgram();
  const said = screenOf(on, { ...about, chosen: 'bnez t0, loop' });
  assert.match(said, /line 1: There is no instruction called ad/);
  assert.match(said, /cannot be run until/);
  assert.match(said, /What they have selected[\s\S]*bnez t0, loop/);
  assert.match(said, /Check my answer: not yet/);
});

test('the memory of the list is there, and the shader is its own screen', () => {
  const on = bench();
  on.open(LABS[1]!);
  assert.match(screenOf(on, about), /1000: 10, 1004: 20, 1008: 5, 1012: 7\. `list` is 1000/);
  on.open(LABS[2]!);
  assert.match(screenOf(on, about), /vec3 colour\(vec2 p\)/);
  assert.doesNotMatch(screenOf(on, about), /Register/);
});

test('what it is shown is said to the person in a few words', () => assert.equal(seenIn(bench(), 'bnez t0, loop  # not zero yet? go round again'), 'Add up with a loop · step 0 of 17 · “bnez t0, loop # not zero…”'));

test('it goes to a step, opens a lab and a panel, and points at a line', () => {
  const on = bench();
  const done: string[] = [];
  assert.equal(act(on, 'step', { to: 9 }, done), undefined);
  assert.equal(on.at, 9);
  act(on, 'lab', { id: 'list' }, done);
  act(on, 'open', { panel: 'time' }, done);
  act(on, 'point', { line: 4, says: 'here' }, done);
  assert.deepEqual(on.pointed, { line: 4, says: 'here' });
  assert.deepEqual(done, ['open assembly', 'lab list', 'open time', 'open assembly']);
  act(on, 'point', { line: 0 });
  assert.equal(on.pointed, null);
});

test('what cannot be done is said with what can, and changes nothing', () => {
  const on = bench();
  assert.match(String(act(on, 'step', { to: 99 })), /from 0 to 17, and not 99/);
  assert.match(String(act(on, 'lab', { id: 'x' })), /no lab called x\. There are loop, list, dots/);
  assert.match(String(act(on, 'open', { panel: 'x' })), /There are time/);
  assert.match(String(act(on, 'point', { line: 'six' })), /whole number/);
  on.write(LABS[0]!, 'ad t0');
  assert.match(String(act(on, 'step', { to: 1 })), /cannot be run/);
  assert.equal(on.at, 0);
});

test('what was pointed at is let go as the person goes on', () => {
  const on = bench();
  on.point({ line: 2, says: 'x' });
  on.transport.step();
  assert.equal(on.pointed, null);
});

test('the code in an answer is found with its language, whole', () => {
  assert.deepEqual(blocksOf('Try this:\n\n```asm\nli t0, 10\nloop:\n```\n\nand\n```\nplain\n```'), [{ lang: 'asm', code: 'li t0, 10\nloop:' }, { lang: '', code: 'plain' }]);
});
