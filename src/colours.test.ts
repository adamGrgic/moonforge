import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Language } from './colours.ts';
import { languageOf, wordsOf } from './colours.ts';
import { LABS } from './labs.ts';
import { BASE, assemble, REGISTERS } from './riscv.ts';

/** A line as its words and what each is, and whatever is nothing in its place. */
const read = (language: Language, line: string): string => wordsOf(language, line).map((one) => `${one.sort}:${line.slice(one.from, one.to)}`).join(' | ');

test('a line of assembly: what is done, where, how much, and why', () => {
  assert.equal(read('assembly', 'addi t0, t0, -1    # one fewer left'), 'op:addi | register:t0 | register:t0 | number:-1 | comment:# one fewer left');
  assert.equal(read('assembly', 'loop: bnez t0, loop'), 'label:loop | jump:bnez | register:t0 | label:loop');
  assert.equal(read('assembly', '  lw   a0, 4(sp) // the first'), 'op:lw | register:a0 | number:4 | register:sp | comment:// the first');
  assert.equal(read('assembly', 'list: .word 3, 0x1F, 0b101'), 'label:list | directive:.word | number:3 | number:0x1F | number:0b101');
  assert.equal(read('assembly', 'one: two: LI x5, 7'), 'label:one | label:two | op:LI | register:x5 | number:7');
});

test('an instruction there is not is left as it is written', () => {
  assert.equal(read('assembly', 'adi t0, t0, 1'), 'register:t0 | register:t0 | number:1');
});

test('every instruction and register the processor knows has its colour', () => {
  for (const op of BASE) assert.match(read('assembly', op), /^(op|jump):/, op);
  for (const one of REGISTERS) assert.equal(read('assembly', `jr ${one}`), `jump:jr | register:${one}`);
  for (const op of ['li', 'la', 'mv', 'nop', 'not', 'neg', 'seqz', 'snez', 'j', 'jr', 'call', 'ret', 'beqz', 'bnez', 'blez', 'bgez', 'bltz', 'bgtz', 'bgt', 'ble', 'bgtu', 'bleu']) {
    assert.ok(!assemble(op).problems.some((one) => /no instruction/.test(one.says)), op);
    assert.match(read('assembly', op), /^(op|jump):/, op);
  }
});

test('a line of a shader: types, what is worked out, and what it is given', () => {
  assert.equal(read('shader', 'vec3 colour(vec2 p) {'), 'type:vec3 | label:colour | type:vec2');
  // size and glow are a shader's own now, declared in its code: only what Moonforge gives is given.
  assert.equal(read('shader', '  if (far < size + .5e1) return sun * glow; // near'), 'jump:if | number:.5e1 | jump:return | comment:// near');
  assert.equal(read('shader', 'float edge = length(p.xy) + sin(time * 2.0);'), 'type:float | op:length | op:sin | given:time | number:2.0');
  assert.equal(read('shader', 'one.size = 1.0; #'), 'number:1.0');
  assert.equal(read('shader', '#define FAR 2'), 'directive:#define FAR 2');
});

test('a line of a recipe: the command, its names and what they are', () => {
  assert.equal(read('recipe', 'raster.adjust.levels input_black=0.08 gamma=1.2 # brighter'), 'op:raster.adjust.levels | name:input_black | number:0.08 | name:gamma | number:1.2 | comment:# brighter');
  assert.equal(read('recipe', 'raster.layer.blend mode=screen colour=#ffcc00 clipped=true'), 'op:raster.layer.blend | name:mode | text:screen | name:colour | text:#ffcc00 | name:clipped | number:true');
  assert.equal(read('recipe', 'raster.adjust.curves points=0,0;0.5,0.6'), 'op:raster.adjust.curves | name:points | number:0 | number:0 | number:0.5 | number:0.6');
  assert.equal(read('recipe', '# only words'), 'comment:# only words');
});

test('no two words lie over each other, and none past its line, in all that came with the app', () => {
  for (const lab of LABS) if (lab.kind !== 'program') for (const line of lab.start.split('\n')) {
    let last = 0;
    for (const one of wordsOf(lab.kind, line)) {
      assert.ok(one.from >= last && one.to > one.from && one.to <= line.length, `${lab.id}: ${line}`);
      last = one.to;
    }
  }
});

test('a block of code is known by the names its language goes by', () => {
  assert.deepEqual(['asm', 'RISC-V', 'glsl', 'rf', 'python', ''].map(languageOf), ['assembly', 'assembly', 'shader', 'recipe', null, null]);
});
