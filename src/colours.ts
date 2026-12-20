// What each word of a line of code is, in the languages of the app: its assembly, its shaders and its recipes. A word that is none of
// these is left as it is written, so that one spelled wrong looks like nothing that is known. Pure: a line at a time.

import { REGISTERS } from './riscv.ts';

export const SORTS = ['op', 'jump', 'register', 'label', 'number', 'name', 'text', 'type', 'given', 'directive', 'comment'] as const;
export type Sort = (typeof SORTS)[number];
export interface Word {
  from: number;
  to: number;
  sort: Sort;
}
export type Language = 'assembly' | 'shader' | 'recipe';

/** The names a language goes by at the head of a block of code in an answer or a lesson. */
const CALLED: Readonly<Record<string, Language>> = { asm: 'assembly', assembly: 'assembly', riscv: 'assembly', 'risc-v': 'assembly', s: 'assembly', glsl: 'shader', shader: 'shader', frag: 'shader', rf: 'recipe', recipe: 'recipe', rocketfactory: 'recipe' };
export const languageOf = (name: string): Language | null => CALLED[name.toLowerCase()] ?? null;

const words = (said: string): ReadonlySet<string> => new Set(said.split(/\s+/).filter(Boolean));
const held = (from: number, text: string, sort: Sort): Word => ({ from, to: from + text.length, sort });

const PLACES = new Set([...REGISTERS, 'fp', ...Array.from({ length: 32 }, (_, n) => `x${n}`)]);
const JUMPS = words('beq bne blt bge bltu bgeu beqz bnez blez bgez bltz bgtz bgt ble bgtu bleu j jal jalr jr call ret');
const OPS = words(`add sub and or xor sll srl sra slt sltu addi andi ori xori slti sltiu slli srli srai lw lh lhu lb lbu sw sh sb lui auipc
  ecall ebreak fence li la mv nop not neg seqz snez`);

function assembly(line: string): Word[] {
  const out: Word[] = [];
  const said = /#|\/\//.exec(line);
  const code = said ? line.slice(0, said.index) : line;
  let first = true;
  for (const one of code.matchAll(/"[^"]*"?|[A-Za-z_.][\w.]*\s*:|[-+]?0[xX][\da-fA-F]+\b|[-+]?0[bB][01]+\b|[-+]?\d+\b|[A-Za-z_.][\w.]*/g)) {
    const [text] = one;
    const from = one.index;
    const word = text.toLowerCase();
    if (text.startsWith('"')) out.push(held(from, text, 'text'));
    // Several labels may stand before an instruction, and it is still the first word after them.
    else if (text.endsWith(':')) out.push(held(from, text.slice(0, -1).trimEnd(), 'label'));
    else if (/^[-+]?\d/.test(text)) out.push(held(from, text, 'number'));
    else if (first) {
      first = false;
      if (word.startsWith('.')) out.push(held(from, text, 'directive'));
      else if (JUMPS.has(word)) out.push(held(from, text, 'jump'));
      else if (OPS.has(word)) out.push(held(from, text, 'op'));
    } else out.push(held(from, text, PLACES.has(word) ? 'register' : 'label'));
  }
  if (said) out.push({ from: said.index, to: line.length, sort: 'comment' });
  return out;
}

export const FLOW = words('if else for while do switch case default break continue return discard');
export const TYPES = words(`void bool int uint float vec2 vec3 vec4 ivec2 ivec3 ivec4 uvec2 uvec3 uvec4 bvec2 bvec3 bvec4 mat2 mat3 mat4 sampler2D
  const in out inout uniform struct highp mediump lowp precision`);
export const DOES = words(`radians degrees sin cos tan asin acos atan sinh cosh tanh pow exp log exp2 log2 sqrt inversesqrt abs sign floor trunc round
  ceil fract mod min max clamp mix step smoothstep length distance dot cross normalize faceforward reflect refract texture texelFetch
  dFdx dFdy fwidth any all not lessThan greaterThan equal matrixCompMult transpose inverse determinant isnan isinf`);
/** What Moonforge gives a shader. */
export const GIVEN = words('time size glow picture pixel');

function shader(line: string): Word[] {
  const out: Word[] = [];
  for (const one of line.matchAll(/\/\/.*$|\/\*.*?(?:\*\/|$)|^\s*#.*$|(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?[uf]?\b|[A-Za-z_]\w*/g)) {
    const [text] = one;
    const from = one.index;
    // A part of something, such as the `size` of `one.size`, is not the word it is spelled as.
    const part = /\.\s*$/.test(line.slice(0, from)) && !/\d\.\s*$/.test(line.slice(0, from));
    if (text.startsWith('//') || text.startsWith('/*')) out.push(held(from, text, 'comment'));
    else if (/^\s*#/.test(text)) out.push(held(from + text.search(/\S/), text.trimStart(), 'directive'));
    else if (/^[\d.]/.test(text)) out.push(held(from, text, 'number'));
    else if (part) continue;
    else if (FLOW.has(text)) out.push(held(from, text, 'jump'));
    else if (TYPES.has(text)) out.push(held(from, text, 'type'));
    else if (GIVEN.has(text)) out.push(held(from, text, 'given'));
    else if (DOES.has(text)) out.push(held(from, text, 'op'));
    else if (text === 'true' || text === 'false') out.push(held(from, text, 'number'));
    else if (/^\s*\(/.test(line.slice(from + text.length))) out.push(held(from, text, 'label'));
  }
  return out;
}

function recipe(line: string): Word[] {
  const out: Word[] = [];
  // A # says why where it stands by itself; in a value it begins a colour.
  const said = /(^|\s)#(?![\da-fA-F]{6}\b)/.exec(line);
  const at = said ? said.index + said[1]!.length : line.length;
  const code = line.slice(0, at);
  const first = /[A-Za-z][\w.-]*/.exec(code);
  if (first && !/^\s*[\w-]+=/.test(code)) out.push(held(first.index, first[0], 'op'));
  for (const one of code.matchAll(/([A-Za-z_][\w-]*)=("[^"]*"?|\S*)/g)) {
    const [, name = '', value = ''] = one;
    out.push(held(one.index, name, 'name'));
    const from = one.index + name.length + 1;
    if (/^[-+]?[\d.]/.test(value)) for (const n of value.matchAll(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi)) out.push(held(from + n.index, n[0], 'number'));
    else if (value) out.push(held(from, value, /^(true|false)$/.test(value) ? 'number' : 'text'));
  }
  if (said) out.push({ from: at, to: line.length, sort: 'comment' });
  return out;
}

const READ: Readonly<Record<Language, (line: string) => Word[]>> = { assembly, shader, recipe };
export const wordsOf = (language: Language, line: string): Word[] => READ[language](line);
