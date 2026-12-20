import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Language } from './colours.ts';
import { DOES, FLOW, GIVEN, TYPES, wordsOf } from './colours.ts';
import type { Command } from './engine/recipe.ts';
import { LABS } from './labs.ts';
import type { About } from './meanings.ts';
import { meaningOf, ownName } from './meanings.ts';
import { BASE, REGISTERS } from './riscv.ts';

/** What the word at `said` means, the first of them in the line. */
const of = (language: Language, line: string, said: string, about: About = {}) => {
  const word = wordsOf(language, line).find((one) => line.slice(one.from, one.to) === said);
  assert.ok(word, `${said} is no word of ${line}`);
  return meaningOf(language, line, word, about);
};
const SHORT = ['li', 'la', 'mv', 'nop', 'not', 'neg', 'seqz', 'snez', 'j', 'jr', 'call', 'ret', 'beqz', 'bnez', 'blez', 'bgez', 'bltz', 'bgtz', 'bgt', 'ble', 'bgtu', 'bleu'];

test('an instruction says what it is, and what its own line does', () => {
  assert.deepEqual(of('assembly', 'addi t1, t1, -1   # one fewer left', 'addi'), { title: 'addi: add a number', says: 'Adds a number written in the line to a register. To take away, the number is negative.', here: 't1 becomes t1 − 1' });
  const here = (line: string) => of('assembly', line, /\S+/.exec(line.replace(/^\w+:\s*/, ''))![0])!.here;
  assert.equal(here('lw t3, 0(t0)'), 't3 gets the 4 bytes at the address in t0');
  assert.equal(here('lw t3, 8(sp)'), 't3 gets the 4 bytes at the address sp + 8');
  assert.equal(here('sw a0, -4(sp)'), 'The 4 bytes at the address sp − 4 become a0');
  assert.equal(here('next: bnez t1, next'), 'To next if t1 is not 0');
  assert.equal(here('la t0, list'), 't0 becomes the address of list');
  assert.equal(here('li t1, 4'), 't1 becomes 4');
  assert.equal(here('add t2, t2, t3'), 't2 becomes t2 + t3');
  assert.equal(here('add t2, t2'), undefined, 'a line that is not whole says only what it is');
});

test('a register says what it is for and what is in it now', () => {
  const about: About = { register: (name) => (name === 't0' ? { now: 1008, uses: 'where the list begins' } : {}) };
  assert.deepEqual(of('assembly', 'lw t3, 0(t0)', 't0', about), { title: 't0: temporary', says: 'Here: where the list begins. One of seven to use as you like. A function you call may change it.', now: '1008' });
  assert.equal(of('assembly', 'mv x5, fp', 'x5', about)!.title, 'x5, which is t0: temporary');
  assert.equal(of('assembly', 'mv x5, fp', 'x5', about)!.now, '1008');
  assert.deepEqual(['x0', 'fp', 'T3'].map(ownName), ['zero', 's0', 't3']);
});

test('a label says where it is', () => {
  const about: About = { label: (name) => (name === 'list' ? { address: 1000, line: 2 } : { line: 8 }) };
  assert.equal(of('assembly', 'la t0, list', 'list', about)!.now, 'address 1000');
  assert.match(of('assembly', 'bnez t1, next', 'next', about)!.says, /on line 8\.$/);
});

test('a number is said in hex and in binary, where that is worth saying', () => {
  assert.equal(of('assembly', 'li t0, 20', '20')!.says, '0x14 in hex. 10100 in binary.');
  assert.equal(of('assembly', 'li t0, 0x1F', '0x1F')!.says, '31 in tens. 11111 in binary.');
  assert.equal(of('assembly', 'li t0, 0b101', '0b101')!.says, '5 in tens. 0x5 in hex.');
  assert.match(of('assembly', 'li t0, -1', '-1')!.says, /^0xFFFFFFFF in hex\. 1{32} in binary\.$/);
  assert.equal(of('assembly', 'li t0, 5', '5'), null);
});

test('nothing that has a colour for what it is goes without a meaning', () => {
  for (const op of [...BASE, ...SHORT]) assert.ok(of('assembly', op, op), op);
  for (const one of REGISTERS) assert.ok(of('assembly', `jr ${one}`, one), one);
  for (const one of ['.data', '.text', '.word', '.half', '.byte', '.zero', '.globl', '.global', '.align']) assert.ok(of('assembly', one, one), one);
  for (const one of [...FLOW, ...TYPES, ...DOES, ...GIVEN]) assert.ok(of('shader', `${one}(`, one), one);
});

test('each is said in whole sentences, and shortly', () => {
  const all = [...[...BASE, ...SHORT].map((one) => of('assembly', one, one)), ...REGISTERS.map((one) => of('assembly', `jr ${one}`, one)), ...[...FLOW, ...TYPES, ...DOES, ...GIVEN].map((one) => of('shader', `${one}(`, one))];
  for (const one of all) {
    assert.match(one!.says, /^["A-Z0-9−a-z].*[.]$/, one!.title);
    assert.ok(one!.says.length <= 130, `${one!.title}: ${one!.says.length}`);
  }
});

test('a recipe says what its command does, and what each name takes', () => {
  const blend: Command = { id: 'raster.layer.blend', title: 'Blend mode', summary: 'Sets how a layer mixes with what is below it.', params: [{ name: 'mode', label: 'Mode', type: 'choice', of: ['normal', 'screen'], default: 'normal' }, { name: 'layer', label: 'Layer', type: 'scalar', min: 0, max: 63, default: 0 }] };
  const about: About = { command: (id) => (id === blend.id ? blend : null) };
  const line = 'raster.layer.blend mode=screen layer=2 # lighter';
  assert.deepEqual(of('recipe', line, 'raster.layer.blend', about), { title: 'Blend mode', says: 'Sets how a layer mixes with what is below it.', here: 'Takes mode, layer' });
  assert.deepEqual(of('recipe', line, 'mode', about), { title: 'mode', says: 'One of normal, screen. It is normal where nothing is said.' });
  assert.equal(of('recipe', line, 'screen', about)!.title, 'mode');
  assert.equal(of('recipe', line, '2', about)!.says, 'From 0 to 63. It is 0 where nothing is said.');
  assert.equal(of('recipe', line, 'mode'), null, 'and nothing while the engine is not here');
});

test('what came with the app is explained word by word', () => {
  let said = 0;
  for (const lab of LABS) if (lab.kind !== 'program') for (const line of lab.start.split('\n')) for (const word of wordsOf(lab.kind, line)) if (meaningOf(lab.kind, line, word)) said += 1;
  assert.ok(said > 60, String(said));
});
