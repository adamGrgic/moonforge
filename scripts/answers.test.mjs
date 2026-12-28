// The checks of the lessons in CUDA, held to what learners may answer (scripts/answers.mjs): what is wrong is not called right, with any of a
// few chances, and what is right is not refused. The lessons' own answers are held to theirs, with more chances, by scripts/c.test.mjs.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answers, changed, TRIED } from './answers.mjs';
import { answered } from './judged.mjs';
import { programs } from './translated.mjs';

const CHANCES = [1, 7920, 15839];
const MOST = 2048;
const all = programs(), tried = answers(all);
// All are begun at once, and each test waits for its own.
const came = answered(tried, CHANCES);

for (const { id } of all)
  test(`${id}: no wrong answer that was tried is called right, and no right one is refused`, async (t) => {
    const amiss = [];
    for (const [at, { what, right }] of tried.entries()) {
      if (tried[at].id !== id) continue;
      const each = await came[at];
      const says = [...new Set(each.map((one) => (one.stage === 'build' ? one.errors.trim() : one.says)))].join(' / ');
      const rights = each.filter((one) => one.right).length;
      t.diagnostic(`${right ? 'right' : 'wrong'}: ${what}. Called right ${rights} times of ${each.length}: ${says}`);
      // A mistake that cannot be built is no trial of the check.
      if (each.some((one) => one.stage === 'build')) amiss.push(`${what}: it could not be built. ${says}`);
      else if (right ? rights < each.length : rights) amiss.push(`${what}: ${right ? 'it is right, and was refused' : 'it is wrong, and was called right'} ${right ? each.length - rights : rights} times of ${each.length}. ${says}`);
    }
    assert.deepEqual(amiss, []);
  });

test('every program in CUDA is tried with at least three wrong answers and two right ones, and no two of them are the same', () => {
  assert.deepEqual(Object.keys(TRIED).sort(), all.map((one) => one.id).sort());
  for (const [id, { wrong, right }] of Object.entries(TRIED)) assert.ok(wrong.length >= 3 && right.length >= 2, `${id} has ${wrong.length} wrong answers and ${right.length} right ones`);
  for (const { id, answer } of all) {
    const codes = [answer, ...tried.filter((one) => one.id === id).map((one) => one.code)];
    assert.equal(new Set(codes).size, codes.length, `${id} has one answer twice`);
  }
});

test('a change of an answer that no longer stands there once is refused, with what to do', () => {
  assert.equal(changed('a/a.cu', 'one two', [['two', 'three']]), 'one three');
  for (const text of ['one', 'two two']) assert.throws(() => changed('a/a.cu', text, [['two', 'three']]), /a\/a\.cu: its answer has “two” \d times.*Change scripts\/answers\.mjs/);
});

test(`what all of them together held in memory stays under ${MOST} MB`, async (t) => {
  await Promise.allSettled(came);
  const held = Math.round(process.resourceUsage().maxRSS / 1024);
  t.diagnostic(`at most ${held} MB`);
  assert.ok(held < MOST, `${held} MB`);
});
