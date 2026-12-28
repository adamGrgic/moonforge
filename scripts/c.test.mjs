// The translator for CUDA (runners/c): every lesson of CUDA by the app's own judge, each with 25 chances, and what could be quietly wrong.
// What it prints is held to a compiler by scripts/translated.mjs, where there is one.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { machine, NAMES } from '../runners/c/machine.ts';
import { run as ran } from '../runners/c/node.mjs';
import { RACES, TIMES, translated } from '../runners/c/translator.ts';
import { isUnknown } from '../src/program.ts';
import { judged } from './judged.mjs';
import { CHANCE, chanceOf, differ, heatFrames, NUMBERS, programs } from './translated.mjs';

const HERE = join(import.meta.dirname, '..', 'runners', 'c');
const CHANCES = Array.from({ length: 25 }, (_, n) => n * 7919 + 1);
const all = programs();
const of = (id) => all.find((one) => one.id === id);

/** None of these is about time but the last, which says its own: a computer out of memory can stand still for longer than the ten seconds. */
const run = (code, how) => ran(code, { seconds: 120, ...how });
const says = (body, before = '') => run(`#include <cuda_runtime.h>\n#include <cstdio>\n#include <cstdlib>\n#include <vector>\n#include <algorithm>\n${before}\nint main() {\n${body}\n}`, { chance: 1 });
const line = (body, before = '') => {
  const came = says(body, before);
  assert.equal(came.exit, 0, came.errors);
  return came.output.trimEnd();
};
/** A program refused before it runs, by what is said of it. */
const refused = (body, before, wanted) => {
  const came = says(body, before);
  assert.deepEqual([came.stage, came.output], ['build', ''], came.output || came.errors);
  assert.match(came.errors, wanted);
};
/** A program stopped as it runs, by what is said of it. */
const stopped = (body, before, wanted, exit = 139) => {
  const came = says(body, before);
  assert.deepEqual([came.stage, came.exit], ['run', exit], came.errors);
  assert.match(came.errors, wanted);
};
const kernel = (inside, grid = '4, 64', size = 256) => [`int *a, h[${size}]; cudaMalloc(&a, sizeof h); cudaMemset(a, 0, sizeof h); k<<<${grid}>>>(a); cudaMemcpy(h, a, sizeof h, cudaMemcpyDeviceToHost);`, `__global__ void k(int *a) { ${inside} }`];

test('there are 17 lessons in CUDA, and every program of each has an answer to hold it to', () => {
  assert.equal(new Set(all.map((one) => one.lesson)).size, 17);
  for (const one of all) assert.ok(one.answer && (one.expect || one.anyOrder || one.tests), one.id);
});

const runs = judged(all, CHANCES);
for (const one of all) {
  test(`${one.id}: with each of 25 chances it is not right as it begins, and its answer is right`, async (t) => {
    const each = await runs.get(one.id);
    assert.deepEqual(each.map(({ chance }) => chance), CHANCES);
    for (const { chance, start, answer } of each) {
      // As it begins it may break, where that is the lesson; it is never refused.
      assert.equal(start.stage, 'run', start.errors);
      assert.equal(start.right, false, `right as it begins, with chance ${chance}`);
      assert.ok(answer.right, `with chance ${chance}: ${answer.says} ${answer.errors}`);
    }
    const slowest = (which) => Math.max(...each.map((run) => run[which].ms)).toFixed(0);
    t.diagnostic(`the slowest: ${slowest('start')} ms as it begins, ${slowest('answer')} ms its answer`);
  });
}

test('the programs said to have chance or a clock in them are those whose lines differ from one chance to the next, and no others', async () => {
  for (const one of all)
    for (const which of ['start', 'answer']) {
      const printed = (await runs.get(one.id)).map((run) => run[which].printed);
      const how = chanceOf(one.id, which), called = `${one.id} ${which}`;
      if (new Set(printed).size > 1) assert.ok(how, `${called} differs from run to run, and CHANCE in scripts/translated.mjs does not say so`);
      // What is held to the compiler in their place is the same with every chance.
      for (const text of printed) assert.deepEqual(differ(text, printed[0], how), [], called);
    }
  for (const id of Object.keys(CHANCE)) assert.ok(of(id.split(' ')[0]), `${id} is no program of a lesson`);
});

test('all of that together takes under 2 GB of memory, so that the other tests have room beside it', async (t) => {
  await Promise.all(runs.values());
  const most = process.resourceUsage().maxRSS / 1024;
  t.diagnostic(`at most ${most.toFixed(0)} MB`);
  assert.ok(most < 2048,`${most.toFixed(0)} MB`);
});

test('a line that differs from the compiler’s is said with both, and one that is missing too', () => {
  assert.deepEqual(differ('a\nb\n', 'a\nc\n', null), ['line 2: the translator says “b”, and the compiler “c”']);
  assert.deepEqual(differ('a\n', 'a\nc\n', null), ['line 2: the translator says “(nothing)”, and the compiler “c”']);
  assert.deepEqual(differ('loss 1.00001\n', 'loss 1\n', { near: 1e-4 }), []);
  assert.equal(differ('loss 1.01\n', 'loss 1\n', { near: 1e-4 }).length, 1);
});

test('nan and -nan count as the same for the comparison, whichever side has the sign', () => {
  assert.deepEqual(differ('it took nan ms, nan\n', 'it took -nan ms, nan\n', null), []);
  assert.deepEqual(differ('-nan\n', 'nan\n', null), []);
  assert.deepEqual(differ('nan of 1.00001\n', '-nan of 1\n', { near: 1e-4 }), []);
});

test('a number beside a nan still differs, and so does all else on a line with one', () => {
  assert.deepEqual(differ('nan\n', '0.5\n', null), ['line 1: the translator says “nan”, and the compiler “0.5”']);
  assert.deepEqual(differ('-1\n', '-nan\n', null), ['line 1: the translator says “-1”, and the compiler “-nan”']);
  assert.equal(differ('nan\n', '0.5\n', { near: 1e-4 }).length, 1);
  assert.equal(differ('nan 2\n', '-nan 3\n', null).length, 1);
  assert.equal(differ('-1\n', '1\n', null).length, 1);
  assert.equal(differ('inf\n', '-inf\n', null).length, 1);
});

test('no lesson is known to the translator: neither its id, nor a kernel or a line of its own', () => {
  const code = readdirSync(HERE).map((one) => readFileSync(join(HERE, one), 'utf8')).join('\n');
  for (const one of all) {
    assert.ok(!code.includes(one.lesson) && !code.includes(one.file), one.id);
    for (const wanted of [...(one.expect ?? []), ...(one.anyOrder ?? [])].flatMap((each) => each.split('\n'))) for (const mark of `'"\``) assert.ok(!code.includes(`${mark}${wanted}`), wanted);
  }
});

test('the text runs with nothing round it, names all the machine gives, and is under the design’s 3,000 lines', () => {
  assert.deepEqual(Object.keys(machine(() => {}, 1).given), NAMES);
  const { code, notes } = translated(of('cu2-race/race.cu').answer);
  assert.ok(!/\beval\b|new Function|\bimport\b|\bWorker\b/.test(code));
  assert.deepEqual(notes, [RACES]);
  assert.match(RACES, /cannot find every one/);
  const lines = readdirSync(HERE).filter((one) => /\.(ts|mjs)$/.test(one)).reduce((sum, one) => sum + readFileSync(join(HERE, one), 'utf8').split('\n').length, 0);
  assert.ok(lines < 3000, String(lines));
});

// ---- What the council asked for ------------------------------------------------------------------------------------------------------------

test('a write through const is refused, however it is written', () => {
  for (const [body, before] of [
    ['', '__global__ void k(const float *a) { a[0] = 1; }'],
    ['', '__global__ void k(const int *a) { atomicAdd(&a[0], 1); }'],
    ['', 'void f(const std::vector<int> &v) { v[0] = 1; }'],
    ['', 'void f(const std::vector<int> &v) { v.push_back(1); }'],
    ['const int n = 4; n = 5;'],
    ['const int n = 4; n++;'],
    ['int x = 1; const int &y = x; y = 2;'],
    ['const float2 p = make_float2(1, 2); p.x = 3;'],
    ['const int row[2] = {1, 2}; row[0] = 3;'],
    ['std::vector<int> v(3); for (const auto &one : v) one = 1;'],
  ]) refused(body, before, /const, and is not (written again|changed)/);
  // Nor is const lost on the way through another name.
  refused('const int n[1] = {1}; int *p = n; *p = 2;', '', /could be written through the other/);
  refused('const int n[1] = {1}; f(n);', 'void f(int *p) { *p = 2; }', /could be written through the other/);
  refused('const int n = 1; f(n);', 'void f(int &p) { p = 2; }', /this is const/);
});

test('a function that must give something back and does not is refused, and one that may not is stopped where it does not', () => {
  refused('printf("%d", f());', 'int f() { }', /line 6: error: “f” must give back int, and comes to its end without a return/);
  refused('', 'float f(int x) { if (x) x++; }', /must give back float/);
  stopped('printf("%d", f(1)); printf("%d", f(-1));', 'int f(int x) { if (x > 0) return 1; }', /line 6: “f” must give back int/, 1);
  assert.equal(line('printf("%d %d %d", f(1), f(-1), g());', 'int f(int x) { if (x > 0) return 1; else return 2; }\nint g() { for (;;) { return 3; } }'), '1 2 3');
});

test('an access outside its own allocation is caught on both sides, also where another allocation begins right there', () => {
  stopped('int *a = (int *)malloc(16), *b = (int *)malloc(64); b[0] = 1; printf("%d", a[4]);', '', /reached past its memory. That piece has 16 bytes, and this was 4 at byte 16/);
  // Nor does the way from one to the other lead there.
  stopped('int *a = (int *)malloc(16), *b = (int *)malloc(64); a[b - a] = 1;', '', /the two lie in different pieces of memory/, 1);
  assert.equal(line('int a[8], *p = a + 6, *none = nullptr; printf("%ld %ld %ld", p - a, a - p, none - none);'), '6 -6 0');
  stopped('std::vector<int> v(3); v.push_back(1); v[4] = 1;', '', /reached past its memory/);
  stopped('int a[4] = {}; int i = -1; printf("%d", a[i]);', '', /reached past its memory/);
  stopped(...kernel('a[256] = 1;'), /reached past its memory/);
  stopped(...kernel('int own[4]; own[threadIdx.x] = 1;'), /reached past its memory/);
  stopped(...kernel('__shared__ int table[64]; table[threadIdx.x + 1] = 1;'), /reached past its memory/);
  stopped('int *a; int h[8] = {}; cudaMalloc(&a, 16); cudaMemcpy(a, h, sizeof h, cudaMemcpyHostToDevice);', '', /reached past its memory/);
  stopped('int *a = (int *)malloc(16); free(a); a[0] = 1;', '', /after it was given back/);
  stopped('int *a = nullptr; printf("%d", *a);', '', /points at nothing/);
  stopped('int *a; printf("%d", *a);', '', /points at nothing/);
});

test('an index of any size, and a pointer moved any way, leads into no other allocation', () => {
  const two = 'int *a = (int *)malloc(1 << 20), *b = (int *)malloc(1 << 20); b[0] = 3;';
  const far = /reached far past its memory|led far out of its memory/;
  for (const wild of [
    'a[262144 + (1 << 30)] = 5;', 'int i = 262144 + (1 << 30); a[i] = 5;', 'unsigned i = 262144u + (3u << 30); a[i] = 5;', 'b[-262144 - (1 << 30)] = 5;',
    'long i = 262144 + 17179869184L; a[i] = 5;', 'size_t i = 1099511627776; a[i] = 5;', '*(a + 262144 + (1 << 30)) = 5;', 'int *p = &a[262144 + (1 << 30)]; *p = 5;',
    'int *p = a + 262144; for (int i = 0; i < 64; i++) { p += 1 << 28; *b = 3; } *p = 5;', 'int *p = a; for (int i = 0; i < 64; i++) p = &p[1 << 28]; *p = 5;',
    'double2 *p = (double2 *)a; p[65536 + (1 << 28)].x = 5;', 'int *none = nullptr; none[1 << 30] = 5;',
  ]) stopped(`${two} ${wild} printf("%d", b[0]);`, 'struct double2 { double x, y; };', wild.includes('none') ? /points at nothing|far/ : far);
  stopped(...kernel('int i = 256 + (1 << 30); a[i] = 1;'), far);
  stopped(...kernel('int i = 256 + (1 << 30); atomicAdd(&a[i], 1);'), far);
  // Whatever stays inside is as it was, from either end and by any type of number.
  assert.equal(line(`${two} int *p = a + 262144; size_t last = 262143; a[last] = 4; p--; char i = 1; int t[2][3] = {{1, 2, 3}, {4, 5, 6}}; int *row = t[i]; printf("%d %d %d %d", *p, p[-0], row[i], *(&t[1][2] - 3));`), '4 4 5 3');
});

test('a whole number of 64 bits past 2^53, or an unsigned one below 0, stops the program and is never wrong in silence', () => {
  assert.equal(line('long a = 94906265; printf("%ld", a * a);'), '9007199136250225');
  stopped('long a = 3000000000; printf("%ld", a * a);', '', /not run in the page yet: a whole number of 64 bits that is past 2\^53/, 1);
  stopped('size_t a = 0; a--; printf("%zu", a);', '', /not run in the page yet/, 1);
});

test('a program that measures its own time says that it needs a compiler, and so does every program of the lesson in C', () => {
  const lesson = programs('c');
  assert.deepEqual([...new Set(lesson.map((one) => one.lesson))], ['dsa10-memory']);
  assert.equal(lesson.length, 3);
  for (const one of lesson) for (const code of [one.start, one.answer].filter(Boolean)) assert.match(translated(code, one.file).says, /^This one needs a compiler\./);
  // One in C++ with no kernel is refused for its clock alone, whatever its name is; one with a kernel says what its times are.
  const timed = '#include <chrono>\n#include <cstdio>\nint main() {\n  auto a = std::chrono::steady_clock::now();\n}';
  assert.deepEqual([translated(timed).line, /needs a compiler/.test(translated(timed).says)], [4, true]);
  assert.match(translated(lesson[0].start).says, /measures how long its own work takes/);
  assert.deepEqual(translated(of('paper2-product/product.cu').start).notes, [RACES, TIMES]);
});

// ---- Threads -------------------------------------------------------------------------------------------------------------------------------

test('a barrier left out is seen with every chance', () => {
  for (const [id, wanted] of [['cu2-shared/shared.cu', '6400 of 6400'], ['cu2-shared/transpose.cu', '4096 of 4096'], ['cu2-sum/sum.cu', 'the sum is 4950000\n'], ['cu3-matmul/tiled.cu', '\n0 of 10000'], ['cu2-shuffle/blocksum.cu', 'the sum is 4950000,']]) {
    const { answer } = of(id), without = answer.replace(/ *__syncthreads\(\);\n/, '');
    assert.notEqual(without, answer, id);
    for (const chance of CHANCES) {
      const came = run(without, { chance });
      assert.equal(came.exit, 0, came.errors);
      assert.ok(!`\n${came.output}`.includes(wanted), `${id}, with chance ${chance}`);
    }
  }
});

const counting = (how) => kernel(how, '64, 64').join('|').split('|');
test('a race is seen however it is written, and atomic adds lose none', () => {
  const count = (how, chance) => {
    const [body, before] = counting(how);
    return Number(run(`#include <cuda_runtime.h>\n#include <cstdio>\n${before}\nint main() { ${body} printf("%d", h[0]); }`, { chance }).output);
  };
  for (const chance of CHANCES) {
    for (const how of ['a[0]++;', 'a[0] += 1;', 'a[0] = a[0] + 1;', 'int was = *a; int more = was + 1; *a = more;']) assert.ok(count(how, chance) < 4096, `${how} with chance ${chance}`);
    assert.equal(count('atomicAdd(a, 1);', chance), 4096);
    assert.equal(count('atomicSub(&a[0], -1);', chance), 4096);
  }
});

test('a check may ask what the stand-in counted: atomic adds and maxes, the last block’s threads, and the launches given one address twice', () => {
  const before = '__global__ void k(int *a, int *b) { if (threadIdx.x < 3) atomicAdd(a, 1); atomicMax(b, 7); }';
  const asked = 'printf("%d %d %d %d,", (int)here::adds, (int)here::maxes, (int)here::block_size.x, (int)here::twice);';
  const room = 'int *a, *b; cudaMalloc(&a, 8); cudaMalloc(&b, 8); cudaMemset(a, 0, 8); cudaMemset(b, 0, 8);';
  assert.equal(line(`${room} ${asked} k<<<2, 16>>>(a, b); ${asked} k<<<1, 8>>>(a, a); ${asked} k<<<1, 4>>>(a, a + 1); ${asked}`, before), '0 0 1 0,6 32 16 0,9 40 8 1,12 44 4 1,');
  // One that never started changes none of them.
  assert.equal(line(`${room} k<<<1, 5000>>>(a, a); ${asked}`, before), '0 0 1 0,');
});

test('the race of the lesson loses adds in every run, and not always as many', () => {
  const counts = CHANCES.map((chance) => Number(/^(\d+) of 4096000$/m.exec(run(of('cu2-race/race.cu').start, { chance }).output)[1]));
  assert.ok(counts.every((one) => one > 0 && one < 4096000), counts.join(' '));
  assert.ok(new Set(counts).size > 5, counts.join(' '));
});

test('a barrier, or a shuffle, that some never come to is said, and does not hang', () => {
  stopped(...kernel('if (threadIdx.x < 3) __syncthreads(); a[threadIdx.x] = 1;'), /wait at a barrier that others never come to/, 1);
  stopped(...kernel('if (threadIdx.x < 3) a[threadIdx.x] = __shfl_down_sync(0xffffffff, 1, 1);'), /by a shuffle that others of their thirty-two never come to/, 1);
});

test('a shuffle hands on within each thirty-two alone, and gives back one’s own past their end', () => {
  const [body, before] = kernel('int i = blockIdx.x * 64 + threadIdx.x; a[i] = __shfl_down_sync(0xffffffff, i, 30); if (i < 0) __shfl_up_sync(0xffffffff, i, 1);', '1, 64');
  assert.equal(line(`${body} printf("%d %d %d %d", h[0], h[1], h[2], h[33]);`, before), '30 31 2 63');
});

test('the card’s memory is shut to main, and the host’s to a kernel', () => {
  const came = says('int *a; cudaMalloc(&a, 32); printf("before\\n"); printf("%d ", a[0]);');
  assert.deepEqual([came.exit, came.output, came.errors], [139, 'before\n', 'The host touched memory of the card. Copy it with cudaMemcpy first.']);
  stopped('std::vector<int> v(8); k<<<1, 1>>>(v.data());', '__global__ void k(int *a) { a[0] = 1; }', /A kernel touched memory of the host/);
  assert.equal(line('int *a, h = 1; cudaMalloc(&a, 4); printf("%d %s", cudaMemcpy(&h, a, 4, cudaMemcpyHostToDevice), cudaGetErrorString(cudaGetLastError()));'), '1 invalid argument');
});

// ---- C++'s own rules -----------------------------------------------------------------------------------------------------------------------

test('C’s numbers and printf are as C’s rules have them, worked out by hand', () => {
  const came = run(NUMBERS, { chance: 1 });
  assert.equal(came.exit, 0, came.errors);
  assert.deepEqual(came.output.trimEnd().split('\n'), [
    '3705032704 3410065408 4294967295 571428571', '-3 -1 -3 1', '-294967296 44', '0 1', '4 -56 -1', '3000000000000 -428571428 -4', '-1294967296',
    '0.3333333433 0.3333333333 100958.344', '0.300000012 0.300000004', '16777216 16777218', '0 2 2 12 -2', '0.2 0.3 1.00 2.67',
    '[   42] [42   ] [00042] [+42] [ 42] [007]', '[   3.142] [3.14    ] [-0003.14] [10000000000.000000]', '10000000000000000000000 123456789012345680.0',
    '[word] [  word] [word  ] [wo] x%', '32 8 8', '3 -3 1000', 'inf -inf 1', '9 4 9 4',
    '0.0001 1e-05 123456 1.23457e+06 0.5 100000 0.666667', '1e+06 1e+100 0 2.5e-07 0.3333333333 -12', '1.234568e+04 9.99e+00 2e+00 0.000000e+00',
    'ff BEEF 40 -5 9', '1.4142135 1.414213562373095 -3.0 3.0', '1 0 -8', 'the end',
  ]);
});

test('the heat lesson, as a learner finishes it, draws the twenty plates that the same sum gives worked out apart', () => {
  const came = run(heatFrames(all), { chance: 1 });
  assert.match(came.output, /in the middle: 23\n$/);
  const frames = [...came.output.matchAll(/^@grid plate (.*)$/gm)].map(([, one]) => JSON.parse(one).flat());
  assert.equal(frames.length, 20);
  let a = Float32Array.from({ length: 576 }, (_, i) => (i < 24 ? 100 : 0));
  for (let step = 1; step <= 600; step++) {
    const b = a.slice();
    for (let y = 1; y < 23; y++) for (let x = 1; x < 23; x++) { const i = y * 24 + x; b[i] = Math.fround(Math.fround(Math.fround(a[i - 1] + a[i + 1]) + a[i - 24]) + a[i + 24]) / 4; }
    a = b;
    // To the even one where a number lies just between two.
    if (step % 30 === 0) assert.deepEqual(frames[step / 30 - 1], [...a].map((one) => { const low = Math.floor(one), rest = one - low; return rest > 0.5 || (rest === 0.5 && low % 2) ? low + 1 : low; }));
  }
});

test('an unsigned number stays one after ^, &, | and ~, whatever its highest bit is', () => {
  assert.equal(line('unsigned a = 0x80000000u, b = 1; printf("%d %d %d %d", (a ^ b) > 5u, (a | b) / 2 == 1073741824u, (a & 0xf0000000u) % 7 == 2, ~b / 2 == 2147483647u);'), '1 1 1 1');
  assert.equal(line('unsigned h = 2166136261u; for (int i = 0; i < 4; i++) { h ^= i; h *= 16777619u; } printf("%u %.1f", h % 1000, h / 2.0);'), (() => {
    let h = 2166136261n;
    for (let i = 0n; i < 4n; i++) h = ((h ^ i) * 16777619n) & 0xffffffffn;
    return `${h % 1000n} ${(Number(h) / 2).toFixed(1)}`;
  })());
});

test('a function that gives a vector is called once, however the vector is used', () => {
  const make = 'std::vector<int> make() { printf("made "); std::vector<int> v = {1, 2, 3}; return v; }';
  assert.equal(line('int sum = 0; for (int one : make()) sum += one; printf("%d ", sum); printf("%d %d", (int)make().size(), make()[1]);', make), 'made 6 made made 3 2');
  refused('printf("%d", make().back());', make, /not run in the page yet: “back” of a vector that has no name/);
});

test('structs given to one another in a row are each their own', () => {
  assert.equal(line('float2 a, b, c = make_float2(1, 2); a = b = c; a.x = 7; b.y = 8; printf("%g %g %g %g %g %g", a.x, a.y, b.x, b.y, c.x, c.y);'), '7 2 1 8 1 2');
});

test('what is written is worked out before where it goes, as C++ has had it since 2017', () => {
  assert.equal(line('int n = 1; auto more = [&]() { n = 10; return 5; }; n += more(); printf("%d", n);'), '15');
  assert.equal(line('int a[4] = {}, i = 0; a[i] = ++i; a[i + 1] += i++; printf("%d %d %d %d", a[0], a[1], a[2], a[3]);'), '0 1 0 1');
  assert.equal(line('std::vector<int> v(1); auto grow = [&]() { v.push_back(3); return 4; }; v[0] = grow(); printf("%d %d", v[0], v[1]);'), '4 3');
});

test('what is written is looked at before anything on the left changes it', () => {
  assert.equal(line('int a[4] = {}, i = 0; a[i++] += i; printf("%d %d %d", a[0], a[1], i);'), '0 0 1');
  assert.equal(line('int2 p[2] = {}; int i = 0; p[i++].x += i; p[i--].y -= i; printf("%d %d %d", p[0].x, p[1].y, i);'), '0 -1 0');
  assert.equal(line('int2 p = make_int2(1, 2), q = make_int2(3, 4); p.x = (p = q).y; printf("%d %d", p.x, p.y);'), '4 4');
  assert.equal(line('std::vector<int> v(1, 7); auto grow = [&]() { v.push_back(8); return 1; }; printf("%d", v[grow()]);'), '8');
  assert.equal(line('int2 a, b = make_int2(1, 2); int n = 0; a = (n++, b); a.x = 5; printf("%d %d", b.x, n);'), '1 1');
});

test('a function that gives a struct is called once, wherever the struct is put', () => {
  const make = 'int2 make(int x) { printf("made "); return make_int2(x, 2); }\nvoid more(int2 *p) { p->x++; }';
  assert.equal(line('int2 p = make(1); more(&p); int2 row[2] = {make(5), make(6)}; printf("%d %d %d", p.x, row[0].x, row[1].y);', make), 'made made made 2 5 2');
});

test('abs gives the type C++ gives, and so do the others when their header has one for each type', () => {
  assert.equal(line('long a = -7; long b = std::abs(a) / 2 * 2; printf("%ld %ld %ld %ld", b, std::abs(a), labs(a), std::abs(-3000000000L));'), '6 7 7 3000000000');
  assert.equal(line('short s = -7; printf("%d %d %.1f %.1f", std::abs(s) / 2, abs(-7) / 2, std::abs(-7.0f) / 2, std::fabs(-7) / 2);'), '3 3 3.5 3.5');
  refused('unsigned a = 7; printf("%u", std::abs(a));', '', /“std::abs” has none for unsigned int/);
  refused('size_t a = 7; printf("%zu", std::abs(a));', '', /“std::abs” has none for unsigned long/);
  refused('long a = -7; printf("%ld", abs(a));', '', /may be the one for int alone.*std::abs/);
  const root = (header) => run(`#include <cstdio>\n#include <${header}>\nint main() { printf("%.12f", sqrt(2.0f)); }`).output;
  assert.deepEqual([root('cmath'), root('math.h')], ['1.414213562373', '1.414213538170']);
});

test('more in the braces of a struct than it has room for is refused, as in a row', () => {
  refused('float2 p = {1, 2, 3};', '', /There is room for 2 here, and more are given/);
  refused('float2 p{1, 2, 3}; float2 *q = &p;', '', /There is room for 2 here, and more are given/);
  assert.equal(line('float2 p = {1}, q{}; printf("%g %g %g", p.x, p.y, q.x);'), '1 0 0');
});

test('a dim3 has 1 where nothing is given, and starts a kernel wherever it lies', () => {
  const [, before] = kernel('atomicAdd(a, 1);');
  const count = (grid, outside = '') => line(`int *a, h[1]; cudaMalloc(&a, 4); cudaMemset(a, 0, 4); ${grid} cudaMemcpy(h, a, 4, cudaMemcpyDeviceToHost); printf("%d", h[0]);`, `${outside}\n${before}`);
  assert.equal(count('dim3 g = {2}; k<<<g, 4>>>(a);'), '8');
  assert.equal(count('dim3 g{2, 3}, *p = &g; p->y = 2; k<<<g, 4>>>(a);'), '16');
  assert.equal(count('k<<<g, 4>>>(a);', 'const dim3 g(3);'), '12');
  for (const [body, outside] of [['dim3 g[2];'], ['std::vector<dim3> g(2);'], ['', 'struct both { dim3 grid; int n; };']]) refused(body, outside, /not run in the page yet: .*dim3/);
});

test('printf fills up a whole number to as many digits as it is asked for, in any base', () => {
  assert.equal(line('printf("[%.8x] [%.4x] [%.4X] [%8.4x] [%.3d] [%.0d] [%08x]", 255, 0xa5, 0xbeu, 10, -7, 0, 255);'), '[000000ff] [00a5] [00BE] [    000a] [-007] [] [000000ff]');
});

test('a part that is left out is left out to its own end, and an #if that is not known is said', () => {
  assert.equal(line('int n = 1;\n#ifdef NOT_HERE\n#if 1\nn = 2;\n#else\nn = 3;\n#endif\nn = 4;\n#endif\nprintf("%d", n);'), '1');
  refused('int n = 1;\n#ifdef NOT_HERE\nn = 2;\n#elif 1\nn = 3;\n#endif', '', /^line 11: error: .*not run in the page yet/);
  refused('#if 1\n#endif', '', /not run in the page yet/);
});

test('a division by zero ends the program as the processor does, with what was printed before it', () => {
  const came = says('int a = 0; printf("before\\n"); printf("%d", 5 / a);');
  assert.deepEqual([came.exit, came.output], [136, 'before\n']);
});

test('what a learner is likely to write next runs too', () => {
  assert.equal(line('int a = 1, b = 2; swap_them(a, b); point(&a); printf("%d %d", a, b);', 'void swap_them(int &x, int &y) { int was = x; x = y; y = was; }\nvoid point(int *p) { *p += 10; }'), '12 1');
  assert.equal(line('std::vector<int> v = {3, 1, 2}; std::sort(v.begin(), v.end(), [](int a, int b) { return a > b; }); for (auto &one : v) one *= 2; auto w = v; w[0] = 9; printf("%d %d %d %d", v[0], v[1], v.back(), (int)w.size());'), '6 4 2 3');
  assert.equal(line('int n = 3; auto f = [&](int x) { n += x; return n; }; f(4); printf("%d", n);'), '7');
  assert.equal(line('dim3 g(2, 3); float2 p = make_float2(1, 2), q = p; q.x = 5; printf("%d %g %g", g.x * g.y * g.z, p.x, q.x);'), '6 1 5');
  assert.equal(line('int t[2][3] = {{1, 2, 3}, {4}}; int sum = 0; for (int i = 0; i < 2; i++) for (int j = 0; j < 3; j++) sum += t[i][j]; do sum--; while (sum > 8); printf("%d %d", sum, (int)sizeof t);'), '8 24');
  assert.equal(line('printf("%d", twice(later(2)));', 'int later(int);\nint twice(int x) { return 2 * x; }\nint later(int x) { return x + 1; }'), '6');
  const [body, before] = kernel('int i = blockIdx.x * blockDim.x + threadIdx.x; a[i] = square(i); put(a, i);');
  assert.equal(line(`${body} printf("%d %d %d", h[3], h[255], square(5));`, `__host__ __device__ int square(int x) { return x * x; }\n__device__ void put(int *a, int i) { __syncthreads(); a[i] += 1; }\n${before}`), '10 65026 25');
});

test('what a vector or a block held is given back, so that a long program does not run out of room', () => {
  assert.equal(line('long sum = 0; for (int i = 0; i < 20000; i++) { std::vector<int> v(5000, 1); int own[100] = {}; sum += v[i % 5000] + own[1]; } printf("%ld", sum);'), '20000');
  assert.equal(line('int most = 0; for (int i = 0; i < 5000; i++) { float *a; if (cudaMalloc(&a, 1000000) == cudaSuccess) most++; cudaFree(a); } printf("%d", most);'), '5000');
  assert.equal(line('float *a; printf("%s", cudaGetErrorString(cudaMalloc(&a, 1000000000)));'), 'out of memory');
});

test('what a compiler refuses is refused, with its line', () => {
  refused('int x = "words";', '', /const char \* cannot stand|const char \* where int/);
  refused('int *a = malloc(4);', '', /C\+\+ asks for it to be said: \(int \*\)/);
  refused('float *a; int *b = a;', '', /cannot stand where int \* is wanted/);
  refused('printf("%d", missing);', '', /“missing” is not known here/);
  refused('k();', '__global__ void k() {}', /started with <<<blocks, threads>>>/);
  refused('', 'int h() { return 1; }\n__global__ void k(int *a) { a[0] = h(); }', /Mark it __device__/);
  refused('', 'int seen = 0;\n__global__ void k(int *a) { a[0] = seen; }', /a kernel cannot reach it/);
  refused('int n = 1; auto f = [](int x) { return x + n; };', '', /takes in nothing/);
  const bare = run('int main() {\n  int *a;\n  cudaMalloc(&a, 4);\n}');
  assert.equal(bare.errors, 'line 3: error: “cudaMalloc” needs a line at the top: #include <cuda_runtime.h>');
  stopped('printf("%d", 1.5);', '', /line 8: printf was asked for %d, and what it was given there is of another kind/, 1);
});

test('what is not known is said so, with its line, and never as the learner’s mistake', () => {
  for (const code of ['switch (1) { case 1: break; }', 'static int n = 0;', 'printf("%p", main);', 'std::vector<bool> v(3);', 'std::string s;', 'long a = 1; printf("%ld", a << 3);', 'goto end;', 'float x = expf(1.0f);', 'int n = 3; int row[n];'])
    refused(code, '', /^line 8: error: .*not run in the page yet/);
});

/** Whether a program that is refused goes on to the computer, after its question, by what is said of it. */
const asks = (body, before = '') => {
  const came = says(body, before);
  assert.deepEqual([came.stage, came.output], ['build', ''], `${body} ${came.output} ${came.errors}`);
  return isUnknown({ ...came, by: { name: 'CUDA', where: 'page' } });
};

test('a slip is explained, and asks nothing: a misspelled name, and one that was never made', () => {
  for (const [body, before, wanted] of [
    ['int count = 1; printf("%d", cuont);', '', /line 8: error: “cuont” is not known here\. Is it “count”\?/],
    ['int count = 1; Count++;', '', /Is it “count”\?/],
    ['int total = 1; totl += 2;', '', /Is it “total”\?/],
    ['prinft("one");', '', /Is it “printf”\?/],
    ['printf("%d", sqare(3));', 'int square(int x) { return x * x; }', /Is it “square”\?/],
    ['int *a; cudaMaloc(&a, 4);', '', /Is it “cudaMalloc”\?/],
    ['flaot x = 1;', '', /Is it “float”\?/],
    ['const flaot x = 1;', '', /Is it “float”\?/],
    ['Pont p;', 'struct Point { float x, y; };', /Is it “Point”\?/],
    ['std::vectr<int> v;', '', /Is it “std::vector”\?/],
    ['', 'viod f() {}', /Is it “void”\?/],
    ['', '__global__ void k(int *a) { a[threadIdx.x + blokIdx.x] = 1; }', /Is it “blockIdx”\?/],
    ['for (int i = 0; i < 3; i++) sum += i;', '', /“sum” is not known here\. It has to be made above/],
    ['for (int i = 0; i < 3; i++) {} printf("%d", i);', '', /“i” is not known here\. It has to be made above/],
    ['Point p = {1, 2}; printf("%g", p.z);', 'struct Point { float x, y; };', /“\.z” is not in Point, which has x and y/],
    ['std::vector<int> v; v.push_bak(1);', '', /A vector has no “push_bak”\. Is it “push_back”\?/],
  ]) {
    assert.equal(asks(body, before), false, body || before);
    refused(body, before, wanted);
  }
  const late = run('#include <cstdio>\nint main() {\n  printf("%d", scale_by_two(2));\n}\nint scale_by_two(int x) { return 2 * x; }');
  assert.equal(late.errors, 'line 3: error: “scale_by_two” is not known here. It stands further down, and C++ reads from the top: say it above, too.');
});

test('what the page does not know still goes on to the computer, also where its name is close to one that is here', () => {
  for (const [body, before] of [
    ['switch (1) { case 1: break; }'], ['float x = expf(1.0f);'], ['printf("%d", helper(3));'], ['printf("%ld", LONG_MAX);'], ['printf("%d", INT8_MAX);'], ['printf("%Lg", LDBL_MAX);'], ['printf("%d", FLT_DIG);'],['printf("%p", stdout);'], ['fprintf(stderr, "one");'], ['char s[9]; sprintf(s, "one");'],
    ['fputs("one", stdout);'], ['int pos = 1; printf("%g", pow(2.0, pos));'], ['uint n = 1;'], ['int4 v = make_int4(1, 2, 3, 4);'], ['std::map<int, int> m;'], ['std::pair<int, int> p;'], ['int x; cudaGetDevice(&x);'],
    ['int block = 1; printf("%ld", (long)clock());'], ['Thing t;'], ['again: ;'], ['tm *now = nullptr;'], ['thing *t = nullptr;'], ['printf("%zu", offsetof(Large, x));', 'struct Large { int x; };'], ['std::vector<int> v; v.reserve(3);'],
    ['printf("%d", alignof(int));'], ['printf("%zu", std::vector<int>(3).size());'], ['', '__global__ void k(int *a) { atomicAnd(a, 1); }'], ['', '__global__ void k(int *a) { a[0] = warpSize; }'], ['', 'template <class T> T *onto(T *a) { return a; }'],
    ['', 'extern "C" { int f(); }'], ['P p = P{.x = 1};', 'struct P { int x; };'], ['auto [a, b] = make_int2(1, 2);'], ['std::vector<int> v(3); std::fill(v.begin(), v.end(), 1);'], ['int counts = 1; std::vector<int> v(3); count(v.begin(), v.end(), 1);'],
    ['', 'enum Kind { one, two };'], ['int tim = 1; printf("%ld", (long)time(nullptr));'], ['std::string word = "one";'], ['auto up = std::less<int>();'], ['int n = 3; n = std::clamp(n, 0, 2);'], ['', 'struct P { int x; int twice() { return 2 * x; } };'],
    ['float cost = 1; float x = cosf(cost);'], ['float pow2 = 2; float x = powf(pow2, 3);'], ['float logs = 8; float x = log2f(logs);'], ['float form = 1; float x = norm(3, &form);'], ['', '__global__ void k(int *a) { int popc = 3; a[0] = __popc(popc); }'],
    ['register int x = 1;'], ['wchar_t c = 1;'], ['cudaDeviceProp p; printf("%d", p.major);'],
  ]) assert.equal(asks(body, before), true, body || before);
  // Of a header the page knows nothing of, no name is said to be a slip.
  const from = (header) => run(`#include <cstdio>\n#include <${header}>\nint main() { printf("%d", optind); }`).errors;
  assert.match(from('unistd.h'), /not run in the page yet/);
  assert.match(from('cmath'), /It has to be made above/);
});

test('the limits of C’s numbers are known to their last digit, each with its type', () => {
  // As the standard has them for a machine of 64 bits: an int of 4 bytes, a long of 8, and a char that has a sign.
  assert.equal(line('printf("%d %d %d %d %d %d", CHAR_BIT, CHAR_MIN, CHAR_MAX, SCHAR_MIN, SCHAR_MAX, UCHAR_MAX);'), '8 -128 127 -128 127 255');
  assert.equal(line('printf("%d %d %d %d %d %u", SHRT_MIN, SHRT_MAX, USHRT_MAX, INT_MIN, INT_MAX, UINT_MAX);'), '-32768 32767 65535 -2147483648 2147483647 4294967295');
  assert.equal(line('printf("%.9g %.9g %.9g %f", FLT_MAX, FLT_MIN, FLT_EPSILON, FLT_MAX);'), '3.40282347e+38 1.17549435e-38 1.1920929e-07 340282346638528859811704183484516925440.000000');
  assert.equal(line('printf("%.17g %.17g %.17g", DBL_MAX, DBL_MIN, DBL_EPSILON);'), '1.7976931348623157e+308 2.2250738585072014e-308 2.2204460492503131e-16');
  // What is shorter than an int has its limits as ints.
  assert.equal(line('printf("%zu %zu %zu %zu %zu", sizeof(CHAR_MAX), sizeof(INT_MIN), sizeof(UINT_MAX), sizeof(FLT_MAX), sizeof(DBL_MAX));'), '4 4 4 4 8');
  assert.equal(line('float most = FLT_MAX, twice = most * 2; printf("%g %g %d %d", twice, -FLT_MAX, INT_MIN + 1 == -INT_MAX, UINT_MAX + 1 == 0);'), 'inf -3.40282e+38 1 1');
});

test('std::numeric_limits gives the most, the least and the least above 0 of a type, as that type', () => {
  assert.equal(line('printf("%d %d %d %u %d", std::numeric_limits<int>::max(), std::numeric_limits<int>::min(), std::numeric_limits<int>::lowest(), std::numeric_limits<unsigned int>::max(), std::numeric_limits<short>::min());'), '2147483647 -2147483648 -2147483648 4294967295 -32768');
  assert.equal(line('printf("%.9g %.9g %.9g %.17g", std::numeric_limits<float>::max(), std::numeric_limits<float>::min(), std::numeric_limits<float>::lowest(), std::numeric_limits<double>::lowest());'), '3.40282347e+38 1.17549435e-38 -3.40282347e+38 -1.7976931348623157e+308');
  assert.equal(line('printf("%zu %zu %d %zu", sizeof(std::numeric_limits<char>::max()), std::numeric_limits<size_t>::min(), std::numeric_limits<bool>::max(), sizeof(std::numeric_limits<double>::min()));'), '1 0 1 8');
  assert.equal(line('int least = std::numeric_limits<int>::max(); for (int n : {5, 3, 4}) if (n < std::numeric_limits<int>::max()) least = std::min(least, n); printf("%d", least);'), '3');
});

test('a limit that the page does not hold to its last digit is refused, and never rounded', () => {
  for (const one of ['LONG_MIN', 'LONG_MAX', 'ULONG_MAX', 'LLONG_MIN', 'LLONG_MAX', 'ULLONG_MAX', 'std::numeric_limits<long>::max()', 'std::numeric_limits<long long>::lowest()', 'std::numeric_limits<size_t>::max()']) {
    refused(`auto n = ${one};`, '', /^line 8: error: .*not run in the page yet: “.*”, a whole number of 64 bits that is past 2\^53/);
    assert.equal(asks(`auto n = ${one};`), true, one);
  }
  for (const one of ['std::numeric_limits<float>::infinity()', 'std::numeric_limits<int>::digits', 'std::numeric_limits<int *>::max()']) assert.equal(asks(`auto n = ${one};`), true, one);
});

test('a limit is a constant, also outside every function, in a kernel, in a #define and as the length of a row', () => {
  const outside = '#define LEAST INT_MIN\nconst int most = INT_MAX;\nfloat nearest = FLT_MAX;\nint counts[UCHAR_MAX + 1];';
  assert.equal(line('constexpr int bits = sizeof(int) * CHAR_BIT; int row[bits] = {}; char all[std::numeric_limits<unsigned char>::max()]; printf("%d %d %g %zu %zu %zu", LEAST, most, nearest, sizeof counts, sizeof row, sizeof all);', outside), '-2147483648 2147483647 3.40282e+38 1024 128 255');
  const [body, before] = kernel('a[threadIdx.x] = threadIdx.x == 0 ? INT_MIN : threadIdx.x == 1 ? INT_MAX : threadIdx.x == 2 ? FLT_MAX > 1e38f : std::numeric_limits<int>::lowest();', '1, 4');
  assert.equal(line(`${body} printf("%d %d %d %d", h[0], h[1], h[2], h[3]);`, before), '-2147483648 2147483647 1 -2147483648');
  refused('int row[FLT_MAX];', '', /line 8: error: The length of a row is a whole number, and this is float/);
  // The program's own name comes before one of these, as before any other.
  assert.equal(line('int INT_MIN = 3; printf("%d", INT_MIN);'), '3');
});

test('the largest of each block is found on the card, each block beginning at INT_MIN', () => {
  // Every number is below 0, so a block that began at 0 would say 0. The largest of block b, of 256, is its first: -1 - 256 * b.
  const code = `#include <cuda_runtime.h>
#include <climits>
#include <cstdio>
#include <vector>
__global__ void largest(const int *in, int *out, int n) {
  __shared__ int best;
  if (threadIdx.x == 0) best = INT_MIN;
  __syncthreads();
  int i = blockIdx.x * blockDim.x + threadIdx.x;
  if (i < n) atomicMax(&best, in[i]);
  __syncthreads();
  if (threadIdx.x == 0) out[blockIdx.x] = best;
}
int main() {
  const int n = 100'000, size = 256, blocks = (n + size - 1) / size;
  std::vector<int> h(n), most(blocks);
  for (int i = 0; i < n; i++) h[i] = -1 - i;
  int *in, *out;
  cudaMalloc(&in, n * sizeof(int));
  cudaMalloc(&out, blocks * sizeof(int));
  cudaMemcpy(in, h.data(), n * sizeof(int), cudaMemcpyHostToDevice);
  largest<<<blocks, size>>>(in, out, n);
  cudaMemcpy(most.data(), out, blocks * sizeof(int), cudaMemcpyDeviceToHost);
  int all = INT_MIN;
  for (int one : most) if (one > all) all = one;
  printf("%d blocks: %d %d %d, and of all %d\\n", blocks, most[0], most[1], most[blocks - 1], all);
}`;
  for (const chance of CHANCES.slice(0, 5)) {
    const came = run(code, { chance });
    assert.deepEqual([came.output, came.errors], ['391 blocks: -1 -257 -99841, and of all -1\n', '']);
  }
});

test('a name close to a limit is told which it is close to, and one that C++ has is not', () => {
  for (const [slip, meant] of [['INT_MX', 'INT_MAX'], ['INT_MNI', 'INT_MIN'], ['FLT_MAXX', 'FLT_MAX'], ['UITN_MAX', 'UINT_MAX'], ['int_max', 'INT_MAX'], ['std::numeric_limit<int>::max()', 'std::numeric_limits']]) {
    assert.equal(asks(`auto n = ${slip};`), false, slip);
    refused(`auto n = ${slip};`, '', new RegExp(`Is it “${meant}”\\?`));
  }
  for (const real of ['UINT8_MAX', 'INT8_MIN', 'WCHAR_MAX', 'LDBL_MIN', 'WINT_MAX', 'LONG_BIT']) assert.equal(asks(`auto n = ${real};`), true, real);
});

test('a loop goes over a list in braces, whose numbers are all worked out before it begins', () => {
  // A third of each with the rest dropped: 0, 85, 333 and 33333. Their sum is 101257.
  assert.equal(line('int sum = 0; for (int n : {1, 256, 1000, 100000}) { sum += n; printf("%d ", n / 3); } printf("%d", sum);'), '0 85 333 33333 101257');
  assert.equal(line('for (auto x : {0.5f, 2.0f, 3.0f,}) printf("%g ", x * x); for (const char *word : {"one", "two"}) printf("%s ", word);'), '0.25 4 9 one two');
  // 2, 4 and 3 are there before `a` is changed: 2 + 2 + 4 + 3.
  assert.equal(line('int a = 2; for (int n : {a, a * a, a + 1}) a += n; printf("%d", a);'), '11');
  assert.equal(line('for (int i : {1, 2, 3, 4}) { if (i == 2) continue; if (i == 4) break; for (long j : {10L, 20L}) printf("%ld ", i * j); }'), '10 20 30 60');
  assert.equal(line('int least = 0; for (const int &n : {5, 7}) { const int *p = &n; least += *p; } printf("%d", least);'), '12');
  const [body, before] = kernel('for (int by : {1, 10}) a[threadIdx.x] += by * threadIdx.x;', '1, 64');
  assert.equal(line(`${body} printf("%d %d", h[2], h[63]);`, before), '22 693');
  refused('for (double x : {1, 2.5}) {}', '', /all of one type.*int and double/);
  refused('for (int n : {}) {}', '', /nothing in these braces/);
  refused('for (int &n : {1, 2}) n = 3;', '', /cannot be another name for const int/);
});

test('a number may have marks between its digits, and a letter or a note beside it stays what it is', () => {
  // 100000 / 7 is 14285 and 5 over; 0xffff is 65535, and 017 is 15.
  assert.equal(line(`int a = 100'000; long b = 3'000'000'000; double d = 1'234.5; unsigned h = 0xff'ff; int o = 0'17; printf("%d %d %ld %.1f %u %d", a / 7, a % 7, b, d, h, o);`), '14285 5 3000000000 1234.5 65535 15');
  assert.equal(line(`int n = 200'000; // it's a mark\nchar c = 'x'; /* 1'0 */ printf("%d %c %c 1'0", n, c, '\\'');`), "200000 x ' 1'0");
  assert.equal(line(`std::vector<int> rising(100'000), last(1000, 3), below(500, -8); printf("%d %d %d", (int)rising.size(), last[999], below[0]);`), '100000 3 -8');
  assert.equal(asks(`int n = 1''0;`), true);
});

test('a struct is made in place, and what is not given in it is 0', () => {
  const outside = 'struct P { float x, y; };\nstruct V { float x, y, z; };\nfloat twice_area(P a, P b, P c) { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }\nfloat sum(const V &v) { return v.x + 10 * v.y + 100 * v.z; }\nP moved(P p) { p.x += 1; return P{p.y, p.x}; }';
  // A triangle with sides of 4 and 3: twice its area is 12. Then 1.5 + 10 * 2.5 + 0, and 1 + 10 + 500.
  assert.equal(line('float x = 1; int y = 2; printf("%g %g %g", twice_area(P{0, 0}, P{4, 0}, P{0, 3}), sum(V{x + 0.5f, y + 0.5f}), sum(V{1, 1, 5}));', outside), '12 26.5 511');
  assert.equal(line('P p = P{1, 2}, q = moved(p); p = P{7}; printf("%g %g %g %g %g", p.x, p.y, q.x, q.y, P{3, 4}.y);', outside), '7 0 2 2 4');
  assert.equal(line('std::vector<P> all; all.push_back(P{1, 2}); all.push_back({3, 4}); P row[2] = {P{5, 6}, {7, 8}}; for (P p : {P{9, 1}, all[1], row[0]}) printf("%g ", p.x * p.y); printf("%g %d", all[0].y, int{3} + int{});', outside), '9 12 30 2 3');
  assert.equal(line('int n = 0; auto next = [&]() { n++; return (float)n; }; P p = P{next(), next()}; printf("%g %g", p.x, p.y);', outside), '1 2');
  assert.equal(line('float x = 2; printf("%g %g", (float(x) + 1) / 2, (P{x, 1}).x);', outside), '1.5 2');
  const [body, before] = kernel('a[threadIdx.x] = dot(P{(float)threadIdx.x, 2}, P{3, 4});', 'dim3{1}, dim3{8, 8}');
  assert.equal(line(`${body} printf("%d %d", h[0], h[7]);`, `struct P { float x, y; };\n__device__ float dot(P a, P b) { return a.x * b.x + a.y * b.y; }\n${before}`), '8 29');
  assert.equal(line('char c{65}; unsigned char most{255}; unsigned all{0xffffffff}; float tenth{0.1}; size_t n{3}; bool is{true}; long far{3000000000}; const int four{4}; int row[four] = {}; float2 q = {1, 2.5}; printf("%c %d %u %.1f %zu %d %ld %d %g", c, most, all, tenth, n, is, far, (int)sizeof row, q.y);'), 'A 255 4294967295 0.1 3 1 3000000000 16 2.5');
  refused('P p = P{1, 2, 3};', outside, /There is room for 2 here, and more are given/);
  refused('int n = int{2.5};', '', /2\.5 does not fit in int/);
  refused('unsigned n{-1};', '', /-1 does not fit in unsigned int/);
  assert.equal(asks('G g = G{1};', 'struct G { int row[2]; };'), true);
});

test('a list in braces, and an empty one, stands where a vector is wanted', () => {
  const outside = 'int total(const std::vector<int> &a) { int sum = 0; for (int one : a) sum += one; return sum + 1000 * (int)a.size(); }\nint own(std::vector<int> a) { a.push_back(4); return total(a); }\nstd::vector<int> upto(int n) { if (n < 0) return {}; if (n == 0) return {7, 8}; std::vector<int> v(n, 1); return v; }';
  assert.equal(line('printf("%d %d %d %d", total({}), total({1, 2, 3}), own({}), own({5}));', outside), '0 3006 1004 2009');
  assert.equal(line('printf("%d %d %d %d", total(upto(-1)), total(upto(0)), total(upto(3)), total(std::vector<int>{20, 1}));', outside), '0 2015 3003 2021');
  assert.equal(line('std::vector<int> v = {1, 2}; v = {}; printf("%d ", (int)v.size()); v = {3, 4, 5}; printf("%d", total(v));', outside), '0 3012');
  // Each is given back as its round ends, or the page would run out of pieces of memory.
  assert.equal(line('long sum = 0; for (int i = 0; i < 200000; i++) sum += total({i % 2}); printf("%ld", sum);', outside), '200100000');
  refused('fill({1});', 'void fill(std::vector<int> &a) { a[0] = 1; }', /wants a variable of the type std::vector<int>/);
  refused('total({1.5});', outside, /1\.5 does not fit in int/);
});

test('putchar prints one letter and gives it back', () => {
  assert.equal(line('for (int x = 0; x < 5; x++) putchar(x % 2 ? \'#\' : \'.\'); int was = putchar(65 + 256); putchar(\'\\n\'); printf("%d", was);'), '.#.#.A\n65');
  stopped('putchar(200);', '', /not run in the page yet: putchar/, 1);
  assert.match(run('int main() { putchar(65); }').errors, /“putchar” needs a line at the top: #include <cstdio>/);
});

test('std::min and std::max take a list in braces of one type', () => {
  // The least of 2.5, -1.5 and 3 is -1.5, whose floor is -2.
  assert.equal(line('float a = 2.5f, b = -1.5f, c = 3; int n = 4; printf("%d %g %d %d", std::max(0, (int)std::floor(std::max({a, b, c}))), std::floor(std::min({a, b, c})), std::min({n, 9, n - 1, 7}), std::max({n}));'), '3 -2 3 4');
  refused('std::min({1, 2.5});', '', /all of one type.*int and double/);
  refused('std::min({});', '', /nothing in these braces/);
});

test('auto * is the pointer it is given, and any pointer stands where void * is wanted', () => {
  const outside = 'void copy(void *to, const void *from, size_t n) { auto *t = (unsigned char *)to; const auto *f = (const unsigned char *)from; for (size_t i = 0; i < n; i++) t[i] = f[i]; }';
  assert.equal(line('int a[3] = {1, 258, -3}, b[3]; copy(b, a, sizeof a); void *any = b; auto *back = (int *)any; auto *second = &b[1]; printf("%d %d %d %d", b[0], b[1], back[2], *second);', outside), '1 258 -3 258');
  refused('int n = 3; auto *p = n;', '', /“auto \*” is an address, and is given int/);
  refused('const int row[2] = {1, 2}; auto *p = row; p[0] = 3;', '', /const, and is not written again/);
  refused('int n = 1; const auto *p = &n; *p = 3;', '', /const, and is not written again/);
  assert.equal(asks('', 'void f(auto *p) {}'), true);
});

test('volatile stands before a type, and changes nothing here: each read and write is done as it is written', () => {
  // 3 + 0 + 1 + 2 + 3 is 9, and twice that is 18.
  assert.equal(line('volatile int n = 3; for (volatile int i = 0; i < 4; i++) n = n + i; const volatile float f = 1.5f; volatile int *p = &n; *p = *p * 2; printf("%d %g %d", n, f, t.count);', 'struct Together { volatile long pad; volatile int count; };\nvolatile Together t;'), '18 1.5 0');
});

test('a program without end is stopped, with what it had printed', () => {
  const came = run('#include <cstdio>\nint main() { printf("before\\n"); for (;;); }', { seconds: 0.3 });
  assert.deepEqual([came.output, came.stopped], ['before\n', 'It ran longer than 0.3 seconds.']);
});
