import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerOf } from '../src/program.ts';
import { eitherWay, run, runApart } from './wgsl.mjs';

/** One thread that puts numbers of a type into `out`, from `a`: `lines` is what it does. */
const one = (lines, { of = 'f32', a = '1 2 3 4', from = of, n = 4, before = '' } = {}) => `//! a = ${a}
//! out = ${n} * 0
//! run main 1
//! show out
@group(0) @binding(0) var<storage, read> a: array<${from}>;
@group(0) @binding(1) var<storage, read_write> out: array<${of}>;
${before}
@compute @workgroup_size(1)
fn main() {
${lines}
}`;
/** What a program shows, which has to be the same both ways. */
const shows = (code) => {
  const came = run(code);
  assert.equal(came.errors, '');
  assert.equal(came.other.output, came.output, 'both ways are alike');
  return came.output;
};
const out = (...all) => shows(one(...all)).replace('out: ', '');
/** The line and the words it is refused with, and whether that is only because it is more than the reader takes. */
const refused = (code) => {
  const came = run(code);
  assert.equal(came.exit, 1, `it was not refused: ${came.output}`);
  return came.beyond ? `beyond, ${came.beyond}` : came.errors;
};
/** The same of lines in a function, by the line they are on there. */
const badly = (lines, how) => refused(one(lines, how)).replace(/line (\d+)/, (_, n) => `line ${n - 9}`);

test('an f32 is rounded at every step, as a card does it, and not at the end alone', () => {
  // In 64 bits this is 1: in 32, the 1 is lost beside 2^24 before the subtraction comes.
  assert.equal(out('out[0] = (a[0] + a[1]) - a[0]; out[1] = a[1] + (a[0] - a[0]);', { a: '16777216 1' }), '0 1 0 0');
  // A third rounded to 32 bits and taken three times is not what it is in 64.
  assert.equal(out('let third = a[0] / 3.0; out[0] = f32(third == 0.3333333432674408); out[1] = f32(a[1] * 0.1 == 0.2);', { a: '1 2' }), '1 1 0 0');
  assert.equal(out('out[0] = round(a[0]); out[1] = round(a[1]); out[2] = round(a[2]); out[3] = fract(a[3]);', { a: '0.5 1.5 -2.5 -0.25' }), '0 2 -2 0.75', 'of two as near, the even one');
  // Numbers written plainly are exact among themselves, and rounded only where they meet an f32.
  assert.equal(out('out[0] = 16777216.0 + 1.0 - 16777216.0; out[1] = BIG + 1.0 - BIG; out[2] = NEAR + 1.0 - NEAR;', { before: 'const BIG = 16777216.0; const NEAR: f32 = 16777216.0;' }), '1 1 0 0');
});

test('u32 and i32 go round at 32 bits, and by nothing gives the number itself', () => {
  assert.equal(out('out[0] = a[0] - 1; out[1] = a[1] + 1; out[2] = a[1] * a[1]; out[3] = 1u << (a[2] + 1);', { of: 'u32', a: '0 4294967295 32' }), '4294967295 0 1 2');
  assert.equal(out('out[0] = a[0] + 1; out[1] = a[1] * 65536; out[2] = -a[2]; out[3] = a[3] / 2;', { of: 'i32', a: '2147483647 65536 -2147483648 -7' }), '-2147483648 0 -2147483648 -3');
  assert.equal(out('out[0] = a[0] / a[1]; out[1] = a[0] % a[1]; out[2] = a[0] % 4; out[3] = ~a[1];', { of: 'u32', a: '7 0' }), '7 0 3 4294967295');
  assert.equal(out('out[0] = u32(a[0]); out[1] = u32(a[1]); out[2] = u32(a[2]); out[3] = u32(i32(a[1]));', { of: 'u32', from: 'f32', a: '2.9 -1.5 5000000000' }), '2 0 4294967040 4294967295');
  const add = '//! n = 4294967295\n//! run main 1\n//! show n\n@group(0) @binding(0) var<storage, read_write> n: atomic<u32>;\n@compute @workgroup_size(2)\nfn main() { atomicAdd(&n, 1); }';
  assert.equal(shows(add), 'n: 1', 'an atomic too');
});

test('vectors, lists of lists, functions and loops do what WGSL says of them', () => {
  assert.equal(out('var v = vec3f(1.0, 2.0, 3.0); v = v.zyx; v.y += 10.0; out[0] = v.x; out[1] = v.y; out[2] = dot(v, vec3f(1.0)); out[3] = (2.0 * v.xy).y;'), '3 12 16 24');
  assert.equal(out('let v = clamp(vec2i(-1, 9), vec2i(0), vec2i(7)); out[0] = f32(v.x); out[1] = f32(v.y); out[2] = fma(2.0, 3.0, 4.0); out[3] = select(1.0, 2.0, v.x == 0 && a[0] == 1.0);'), '0 7 10 2');
  assert.equal(out('var t: array<array<u32, 3>, 2>; for (var i = 0u; i < 6; i++) { if (i == 4) { continue; } t[i / 3][i % 3] = i; } out[0] = t[1][2]; out[1] = t[1][1]; out[2] = LIST[a[0]].y; out[3] = sum(3, 4);', { of: 'u32', before: 'const LIST = array<vec2u, 2>(vec2u(1, 2), vec2u(3, 4));\nfn sum(x: u32, y: u32) -> u32 { return twice(x).y + y; }\nfn twice(x: u32) -> vec2u { return vec2u(x, x * 2); }' }), '5 0 4 10');
  // What stands to the right of && is not read where the left has settled it.
  assert.equal(out('var i = 0u; while (i < arrayLength(&a) && a[i] < 3) { i++; } out[0] = i;', { of: 'u32' }), '2 0 0 0');
});

test('each thread is told its group, its place there, and its place among all, across, down and deep', () => {
  const ids = `//! out = 32 * 0
//! run main 2 1 2
//! show out
@group(0) @binding(0) var<storage, read_write> out: array<u32>;
@compute @workgroup_size(2, 4)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(workgroup_id) group: vec3u, @builtin(local_invocation_id) at: vec3u,
        @builtin(local_invocation_index) place: u32, @builtin(num_workgroups) all: vec3u) {
  out[(id.z * 4 + id.y) * 4 + id.x] = group.z * 10000 + group.x * 1000 + at.y * 100 + at.x * 10 + place + 100000 * all.z;
}`;
  const rows = [0, 1].flatMap((z) => [0, 1, 2, 3].flatMap((y) => [0, 1].flatMap((g) => [0, 1].map((x) => 200000 + z * 10000 + g * 1000 + y * 100 + x * 10 + y * 2 + x))));
  // As `show` prints it, a whole number is written out.
  assert.equal(shows(ids), `out: ${rows.join(' ')}`);
});

const TURN = (barrier, take = '7 - place') => `//! a = 1..16
//! run main 2
//! show a
@group(0) @binding(0) var<storage, read_write> a: array<f32>;
var<workgroup> table: array<f32, 8>;
@compute @workgroup_size(8)
fn main(@builtin(global_invocation_id) id: vec3u, @builtin(local_invocation_index) place: u32) {
  table[place] = a[id.x];
  ${barrier}
  a[id.x] = table[${take}];
}`;
test('at a barrier every thread of a group has come before one goes on, and each group finds its table empty', () => {
  assert.equal(shows(TURN('workgroupBarrier();')), 'a: 8 7 6 5 4 3 2 1 16 15 14 13 12 11 10 9');
  const empty = '//! out = 3 * 0\n//! run main 3\n//! show out\n@group(0) @binding(0) var<storage, read_write> out: array<u32>;\nvar<workgroup> n: atomic<u32>;\n@compute @workgroup_size(5)\nfn main(@builtin(workgroup_id) g: vec3u, @builtin(local_invocation_index) i: u32) { atomicAdd(&n, 1); wait(); if (i == 0) { out[g.x] = atomicLoad(&n); } }\nfn wait() { workgroupBarrier(); }';
  assert.equal(shows(empty), 'out: 5 5 5');
});

test('a program that lacks a barrier it needs comes out differently in the two orders, and is refused for it', () => {
  const lab = { file: 'table.wgsl', expect: ['a: 1 1 2 3 4 5 6 7 9 9 10 11 12 13 14 15'] };
  const judge = (came) => answerOf(lab, came);
  // Each takes what the one before it put down: first to last it is there by luck, and last to first it is not.
  const lucky = run(TURN('', 'max(place, 1) - 1'));
  assert.ok(judge(lucky).right, 'in one order it looks right');
  assert.ok(!judge(lucky.other).right);
  const said = eitherWay(judge, lucky);
  assert.ok(!said.right && said.leans);
  assert.match(said.says, /^It is right with its threads run first to last, and not last to first, so it leans on an order no card promises\. Is a barrier missing/);
  assert.ok(eitherWay(judge, run(TURN('workgroupBarrier();', 'max(place, 1) - 1'))).right, 'with its barrier it is right both ways');
});

test('what no card promises may differ where the answer does not look at it', () => {
  const tickets = '//! kept = 4 * 0\n//! n = 0\n//! run main 1\n//! show kept\n//! show n\n@group(0) @binding(0) var<storage, read_write> kept: array<u32>;\n@group(0) @binding(1) var<storage, read_write> n: atomic<u32>;\n@compute @workgroup_size(4)\nfn main(@builtin(local_invocation_index) i: u32) { let t = atomicAdd(&n, 1); kept[t] = i; }';
  const came = run(tickets);
  assert.deepEqual([came.output, came.other.output], ['kept: 0 1 2 3\nn: 4', 'kept: 3 2 1 0\nn: 4']);
  assert.ok(eitherWay((each) => answerOf({ file: 'a.wgsl', expect: ['n: 4'] }, each), came).right);
});

test('a place past the end is nothing in one run and the last place in the other, so an answer that leans on it is refused, with its line', () => {
  const came = run(one('  out[0] = a[u32(a[3])];\n  out[u32(a[3])] = 9.0;'));
  assert.deepEqual([came.output, came.other.output], ['out: 0 0 0 0', 'out: 4 0 0 9']);
  assert.equal(came.past, 10);
  const said = eitherWay((each) => answerOf({ file: 'a.wgsl', expect: ['out: 0 0 0 0'] }, each), came);
  assert.match(said.says, /leans on what lies past the end of a list \(line 10\)/);
  // Read, and then left alone: both ways are alike, and so would every card be.
  assert.equal(out('let i = u32(a[3]); out[0] = select(a[i], 7.0, i >= 4);'), '7 0 0 0');
  assert.equal(badly('var t: array<f32, 4>;\nout[0] = t[4];'), 'line 2: error: place 4 is outside an array<f32, 4>', 'one that is known to be outside is refused as it is read');
});

test('it refuses what a card refuses, each by its line', () => {
  const says = (lines, line, words, how) => assert.match(badly(lines, how), new RegExp(`^line ${line}: error: .*${words}`));
  says('let x = 1;\nout[0] = x;', 2, 'takes an f32, and is given an i32');
  says('out[0] = a[0] * f32(1)\n;out[1] = a[0] * 1u;', 2, 'numbers of one kind');
  says('let x = 1.0;\nx = 2.0;', 2, 'x cannot be changed');
  says('a[0] = 1.0;', 1, 'a can only be read');
  says('out[0] = b[0];', 1, 'nothing is called b');
  says('out[0] = 1.0', 2, '; is missing before }');
  says('let u = 1u;\nout[0] = f32(-u);', 2, 'no numbers below 0');
  says('if (a[0] == 1.0 && a[1] == 2.0 || a[2] == 3.0) { return; }', 1, 'needs brackets');
  says('out[0] = f32(1u << 1u + 1u);', 1, 'needs brackets');
  says('let target = 1;', 1, 'target is a word WGSL keeps');
  says('let x = 1; let x = 2;', 1, 'x is made twice');
  says('if (a[0]) { return; }', 1, 'if asks true or false');
  says('max(1, 2);', 1, 'nothing is done with it');
  says('out[0] = f32(1u / 0u);', 1, 'by 0');
  says('let i: u32 = -1;', 1, '-1 is no u32');
  says('out[0] = 012;', 1, '01 is no number');
  says('for (var i = 0u; i < 4; i++) { out[i] = 1.0; }\nout[i] = 2.0;', 2, 'nothing is called i');
  says('let half = 0.5;\nout[0] = f(half);', -2, 'can come to its end', { before: 'fn f(x: f32) -> f32 { if (x > 0.0) { return x; } }' });
  says('out[0] = f(1.0);', -2, 'comes to call itself', { before: 'fn f(x: f32) -> f32 { return f(x); }' });
  assert.match(refused(TURN('table[0] = 1.0;').replace('array<f32, 8>;', 'array<f32>;')), /^line 5: error: table is on the group's table, and has to say how long it is/);
  assert.match(refused(TURN('').replace('@workgroup_size(8)', '@workgroup_size(512)')), /^line 6: error: a group of 512 by 1 by 1 is more than/);
  const box = (type, how, fill) => refused(`//! n = ${fill}\n//! run main 1\n//! show n\n@group(0) @binding(0) var<storage, ${how}> n: ${type};\n@compute @workgroup_size(1)\nfn main() { n[0] += 1; }`);
  assert.match(box('array<atomic<u32>, 2>', 'read_write', '0 0'), /^line 6: error: n holds atomics, and only atomicLoad/);
  assert.match(box('array<atomic<u32>, 2>', 'read_write', '0'), /^line 4: error: n is an array<atomic<u32>, 2> and needs 2 numbers, and \/\/! n gives it 1/);
  assert.match(box('array<atomic<u32>, 2>', 'read', '0 0'), /^line 4: error: .*read_write/);
  assert.match(refused('//! run main 1\nfn main() {}'), /^error: line 1: there is no entry point called main/, 'what planOf says is said as it says it');
});

test('a barrier that not every thread is sure to come to is refused, as WGSL refuses it', () => {
  const says = (barrier, words = /not every thread of a group is sure to come to this barrier/) => assert.match(refused(TURN(barrier)), words);
  says('if (place == 0) { workgroupBarrier(); }');
  says('if (place == 0) { return; }\n  workgroupBarrier();');
  says('for (var i = 0u; i < place; i++) { workgroupBarrier(); }');
  says('for (var i = 0u; i < 4; i++) { if (i == place) { break; } workgroupBarrier(); }');
  says('var n = 2u; if (table[0] > 1.0) { n = 3u; }\n  if (n == 2) { workgroupBarrier(); }');
  assert.equal(shows(TURN('for (var half = 4u; half > 0; half /= 2) { if (place < half) { table[place] += 0.0; } workgroupBarrier(); }')), 'a: 8 7 6 5 4 3 2 1 16 15 14 13 12 11 10 9', 'one that all come to in a loop is not');
});

test('what is only more than it takes is said as that, by its line, and never as wrong', () => {
  const says = (lines, line, what) => assert.equal(badly(lines), `beyond, line ${line}: ${what} is more than this reader takes`);
  says('out[0] = a[0];\nout[1] = sin(a[0]);', 2, 'sin');
  says('let i = 0;\nloop { break; }', 2, 'loop');
  says('switch (1) { default: {} }', 1, 'switch');
  says('let p = vec2(1.0, 2.0);', 1, 'vec2(…) that does not say what it is of');
  assert.match(refused(`struct Two { a: f32 }\n${one('')}`), /^beyond, line 1: struct is more than/);
  const heavy = '//! n = 0\n//! run main 4096 times 10\n@group(0) @binding(0) var<storage, read_write> n: atomic<u32>;\n@compute @workgroup_size(64)\nfn main() { for (var k = 0u; k < 4096; k++) { atomicAdd(&n, 1); } }';
  assert.match(refused(heavy), /^beyond, some 11 thousand million rounds are for a card, and too much for a processor/);
});

test('a loop with no end is ended, and one run apart is ended by the clock', async () => {
  assert.match(refused(one('var i = 1u; while (i > 0) { i = 1u; }')), /^line 10: error: this loop goes round more than 1048576 times/);
  const came = await runApart(one('out[0] = 1.0;'));
  assert.deepEqual([came.output, came.other.output, came.exit], ['out: 1 0 0 0', 'out: 1 0 0 0', 0]);
  const slow = one('for (var i = 0u; i < 1000000; i++) { for (var j = 0u; j < 1000000; j++) { out[0] += 1.0; } }');
  assert.equal((await runApart(slow, { seconds: 1 })).stopped, 'It ran longer than 1 seconds.');
});

test('`round` counts every run from the first, and what is shown every so often is shown then', () => {
  const rounds = '//! a = 0 0\n//! run main 1 times 3\n//! run last 1\n//! show a every 2\n//! bars a\n//! time\n@group(0) @binding(0) var<storage, read_write> a: array<u32>;\n@group(0) @binding(1) var<uniform> round: u32;\n@compute @workgroup_size(1)\nfn main() { a[0] += round; }\n@compute @workgroup_size(1)\nfn last() { a[1] = round; }';
  assert.equal(shows(rounds), 'a: 1 0\n@bars a [3, 3]');
});
