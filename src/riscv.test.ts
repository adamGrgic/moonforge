// node --test src/*.test.ts

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { modelProblems } from '../../moonglass/src/core/simulation.ts';
import { assemble, BASE, explained, modelOf, MOST_STEPS, REGISTERS, runOf, step, wordAt } from './riscv.ts';

const read = (text: string) => {
  const { program, problems } = assemble(text);
  assert.deepEqual(problems, []);
  return program!;
};
const ends = (text: string) => runOf(read(text)).at(-1)!;
const held = (text: string, name: string) => ends(text).registers[(REGISTERS as readonly string[]).indexOf(name)];
const wrong = (text: string) => assemble(text).problems.map((one) => one.says).join(' ');

test('there are forty instructions', () => assert.equal(BASE.length, 40));

// Each worked out by hand: a, b, what comes of it.
const MADE: [string, number, number, number][] = [
  ['add', 7, -9, -2], ['add', 2147483647, 1, -2147483648], ['sub', 7, 9, -2], ['sub', -2147483648, 1, 2147483647],
  ['and', 12, 10, 8], ['or', 12, 10, 14], ['xor', 12, 10, 6], ['xor', -1, 5, -6],
  ['sll', 1, 31, -2147483648], ['sll', 1, 33, 2], ['srl', -1, 28, 15], ['sra', -16, 2, -4], ['sra', -1, 31, -1],
  ['slt', -1, 1, 1], ['slt', 1, -1, 0], ['sltu', -1, 1, 0], ['sltu', 1, -1, 1], ['sltu', 5, 5, 0],
];
for (const [op, a, b, made] of MADE) test(`${op} of ${a} and ${b} is ${made}`, () => assert.equal(held(`li t0, ${a}\nli t1, ${b}\n${op} t2, t0, t1`, 't2'), made));

const WITH_A_NUMBER: [string, number, number, number][] = [
  ['addi', 5, -6, -1], ['andi', 255, 15, 15], ['andi', -1, -2048, -2048], ['ori', 8, 1, 9], ['xori', 5, -1, -6],
  ['slti', -5, -4, 1], ['sltiu', 5, -1, 1], ['sltiu', 0, 1, 1], ['slli', 3, 4, 48], ['srli', -1, 31, 1], ['srai', -64, 3, -8],
];
for (const [op, a, n, made] of WITH_A_NUMBER) test(`${op} of ${a} and ${n} is ${made}`, () => assert.equal(held(`li t0, ${a}\n${op} t2, t0, ${n}`, 't2'), made));

const JUMPS: [string, number, number, boolean][] = [
  ['beq', 3, 3, true], ['beq', 3, 4, false], ['bne', 3, 4, true], ['bne', 3, 3, false], ['blt', -1, 0, true], ['blt', 0, 0, false],
  ['bge', 0, 0, true], ['bge', -1, 0, false], ['bltu', 1, -1, true], ['bltu', -1, 1, false], ['bgeu', -1, 1, true], ['bgeu', 1, 2, false],
];
for (const [op, a, b, goes] of JUMPS) test(`${op} of ${a} and ${b} ${goes ? 'jumps' : 'goes on'}`, () => assert.equal(held(`li t0, ${a}\nli t1, ${b}\n${op} t0, t1, there\nli t2, 1\nthere:\nnop`, 't2'), goes ? 0 : 1));

test('a large number takes two instructions and is whole', () => {
  for (const n of [2048, -2049, 4096, 305419896, -2147483648, 2147483647, 0x7ffff800]) assert.equal(held(`li t0, ${n}`, 't0'), n | 0);
  assert.equal(held('li t0, 0xffffffff', 't0'), -1);
  assert.equal(held('lui t0, 1', 't0'), 4096);
  assert.equal(held('nop\nauipc t0, 1', 't0'), 4100);
});

test('what is kept in memory is read back, with its sign or without', () => {
  const kept = '.data\nhere: .word -2\n.text\nla t0, here\n';
  assert.equal(held(`${kept}lw t1, 0(t0)`, 't1'), -2);
  assert.equal(held(`${kept}lh t1, 0(t0)`, 't1'), -2);
  assert.equal(held(`${kept}lhu t1, 0(t0)`, 't1'), 65534);
  assert.equal(held(`${kept}lb t1, 0(t0)`, 't1'), -2);
  assert.equal(held(`${kept}lbu t1, 1(t0)`, 't1'), 255);
  assert.equal(wordAt(ends(`${kept}li t1, 7\nsb t1, 0(t0)`).memory, 1000), -249);
  assert.equal(wordAt(ends(`${kept}li t1, 7\nsh t1, 2(t0)`).memory, 1000), 524286);
  assert.equal(wordAt(ends(`${kept}li t1, 7\nsw t1, 4(t0)`).memory, 1004), 7);
});

test('a function is called and comes back', () => {
  assert.equal(held('li a0, 20\ncall twice\nmv s0, a0\nebreak\ntwice:\nadd a0, a0, a0\nret', 's0'), 40);
});

test('the register called zero stays 0', () => assert.equal(held('li zero, 5', 'zero'), 0));

test('every short form does what its long one does', () => {
  assert.equal(held('li t0, 6\nnot t1, t0', 't1'), -7);
  assert.equal(held('li t0, 6\nneg t1, t0', 't1'), -6);
  assert.equal(held('seqz t1, t0', 't1'), 1);
  assert.equal(held('li t0, -3\nsnez t1, t0', 't1'), 1);
  const goes = (line: string, t0: number, t1 = 0) => held(`li t0, ${t0}\nli t1, ${t1}\n${line} there\nli t2, 1\nthere: nop`, 't2') === 0;
  assert.deepEqual([goes('beqz t0,', 0), goes('bnez t0,', 1), goes('blez t0,', 0), goes('bgez t0,', 0), goes('bltz t0,', -1), goes('bgtz t0,', 1), goes('j', 0)], Array(7).fill(true));
  assert.deepEqual([goes('blez t0,', 1), goes('bgez t0,', -1), goes('bltz t0,', 0), goes('bgtz t0,', 0)], Array(4).fill(false));
  assert.deepEqual([goes('bgt t0, t1,', 2, 1), goes('ble t0, t1,', 1, 1), goes('bgtu t0, t1,', -1, 1), goes('bleu t0, t1,', 1, -1)], Array(4).fill(true));
  assert.deepEqual([goes('bgt t0, t1,', 1, 1), goes('ble t0, t1,', 2, 1), goes('bgtu t0, t1,', 1, -1), goes('bleu t0, t1,', -1, 1)], Array(4).fill(false));
});

test('the loop of the first lab takes 17 steps and makes 15', () => {
  const states = runOf(read('li t0, 5\nli t1, 0\nloop:\nadd t1, t1, t0\naddi t0, t0, -1\nbnez t0, loop'));
  assert.equal(states.length - 1, 17);
  assert.equal(states.at(-1)!.registers[6], 15);
  assert.equal(explained(read('li t0, 3'), runOf(read('li t0, 3'))[0]!), 't0 becomes 3.');
});

test('a step changes nothing of the state it was given, and keeps to the rules of a simulation', () => {
  const program = read('.data\na: .word 1, 2\n.text\nla t0, a\nli t1, 9\nsw t1, 4(t0)\nlw t2, 4(t0)\nloop: addi t2, t2, -1\nbnez t2, loop');
  assert.deepEqual(modelProblems(modelOf(program), 25), []);
  const states = runOf(program);
  const before = JSON.stringify(states[2]);
  step(program, states[2]!);
  assert.equal(JSON.stringify(states[2]), before);
});

test('a program that never ends is stopped and says so', () => {
  const states = runOf(read('again: j again'));
  assert.equal(states.length - 1, MOST_STEPS);
  assert.match(states.at(-1)!.stopped!, /Does its loop ever end/);
});

test('what goes wrong as it runs stops it where it is, with why', () => {
  assert.match(ends('lw t0, 0(zero)').stopped!, /^Address 0 is outside the memory/);
  assert.match(ends('li t0, 1002\nlw t1, 0(t0)').stopped!, /multiple of 4/);
  assert.match(ends('li t0, 400\njr t0').stopped!, /jumped to 400/);
});

test('each mistake has its own sentence, on its line and at its letters', () => {
  assert.match(wrong('ad t0, t1, t2'), /no instruction called ad\. Did you mean add\?/);
  assert.match(wrong('add t0, t1, t9'), /t9 is not a register/);
  assert.match(wrong('add t0, t1, 5'), /To add a number, write addi/);
  assert.match(wrong('addi t0, t1, t2'), /To add a register, write add/);
  assert.match(wrong('add t0, t1'), /add takes a register, then a register, then a register/);
  assert.match(wrong('loop:\nbnez t0, lop'), /no label called lop\. Did you mean loop\?/);
  assert.match(wrong('a: nop\na: nop'), /two labels called a/);
  assert.match(wrong('addi t0, t0, 5000'), /from -2048 to 2047/);
  assert.match(wrong('lw t0, t1'), /not a place in memory/);
  assert.match(wrong('.word 5'), /Write \.data/);
  assert.match(wrong('ret t0'), /ret takes nothing/);
  assert.deepEqual(assemble('nop\n  add t0, t1, t9').problems.map(({ line, from, to }) => [line, from, to]), [[2, 15, 17]]);
});

// The usual mistakes that once got a sentence sending them the wrong way, or none: each with what to do, at its letters.
const marked = (text: string) => assemble(text).problems.map(({ line, from, to, says }) => ({ line, at: text.split('\n')[line - 1]!.slice(from! - 1, to! - 1), says }));

test('a label written without its colon, on a line of its own, is said to want one', () => {
  assert.deepEqual(marked('li t0, 5\nloop\naddi t0, t0, -1\nbnez t0, loop'), [{ line: 2, at: 'loop', says: 'There is no instruction called loop. A label ends with a colon: put one after loop.' }]);
});

test('a label written without its colon, before an instruction, is said to want one', () => {
  assert.deepEqual(marked('loop li t0, 1'), [{ line: 1, at: 'loop', says: 'A label ends with a colon: put one after loop.' }]);
  assert.deepEqual(marked('.data\nhere .word 5'), [{ line: 2, at: 'here', says: 'A label ends with a colon: put one after here.' }]);
});

test('an instruction nothing like any there is gets no guess', () => {
  assert.deepEqual(marked('push t0'), [{ line: 1, at: 'push', says: 'There is no instruction called push.' }]);
});

test('a register written in capitals is said to be written in small letters', () => {
  assert.deepEqual(marked('li T0, 1'), [{ line: 1, at: 'T0', says: 'Registers are written in small letters: write t0.' }]);
  assert.deepEqual(marked('lw t0, 0(SP)'), [{ line: 1, at: '0(SP)', says: 'Registers are written in small letters: write sp.' }]);
});

test('a number given to mv is said to want li', () => {
  assert.deepEqual(marked('mv t0, 5'), [{ line: 1, at: '5', says: '5 is a number, and mv wants a register here. To put a number in, write li.' }]);
});

test('two instructions on a line, or a semicolon after one, are each said at the semicolon', () => {
  assert.deepEqual(marked('li t0, 1; li t1, 2'), [{ line: 1, at: ';', says: 'One instruction on a line: put what comes after ; on a line of its own.' }]);
  assert.deepEqual(marked('li t0, 1;'), [{ line: 1, at: ';', says: 'A line ends an instruction by itself: leave out the ;.' }]);
});

test('a semicolon is said to put what follows on a line of its own only where an instruction, a label or a directive follows it', () => {
  const own = 'One instruction on a line: put what comes after ; on a line of its own.';
  for (const text of ['li t0, 1; LI t1, 2', 'li t0, 1 ; loop: nop', 'nop; .word 5']) assert.deepEqual(marked(text), [{ line: 1, at: ';', says: own }], text);
});

test('a semicolon with other words after it, after an instruction or alone on its line, is said to be written # for a note', () => {
  const note = 'A note begins with #: write # in place of the ;.';
  assert.deepEqual(marked('li t0, 1 ; a note'), [{ line: 1, at: ';', says: note }]);
  assert.deepEqual(marked('nop\n; a note'), [{ line: 2, at: ';', says: note }]);
});

test('a directive that is not known is said before a semicolon in what it holds', () => {
  assert.deepEqual(marked('.data\n.string "a; b"'), [{ line: 2, at: '.string', says: '.string is not known here. There are .data, .text, .word, .half, .byte and .zero.' }]);
});

test('a number put in zero is not marked, so that it runs as on a real processor, and the step there says zero is always 0', () => {
  // Marking it would have the page and the notebook hide its run until it was mended, so it is said as it runs instead.
  const program = read('li zero, 5\nli t0, 1');
  assert.equal(explained(program, runOf(program)[0]!), 'This changes nothing: the register called zero is always 0.');
  assert.equal(held('li zero, 5\nli t0, 1', 't0'), 1);
});

test('a guess is made only where the word is near to what was written', () => {
  const guess = (text: string) => /Did you mean (\w+)\?/.exec(wrong(text))?.[1] ?? null;
  assert.deepEqual(['mov t0, t1', 'ad t0, t1, t2', 'addii t0, t1, 1', 'bnezz t0, x\nx:', 'rett', 'loop:\nj lop', 'again:\nj agian'].map(guess), ['mv', 'add', 'addi', 'bnez', 'ret', 'loop', 'again']);
  assert.deepEqual(['push t0', 'pop t0', 'nap t0', 'loop', 'halt', 'loop:\nj end'].map(guess), [null, null, null, null, null, null]);
});

test('what was taken before is taken still', () => {
  for (const text of ['add t0 t1 t2', 'LI t0, 1', 'li t0, 1 // words', 'li t0, 1 # words', 'loop: li t0, 1', 'loop:li t0, 1', 'Loop:\nj Loop', 'li x5, 1\nmv fp, x5', '.data\nhere: .word 5\n.text\nla t0, here\nlw t1, 0(t0)'])
    assert.deepEqual(assemble(text).problems, [], text);
});
