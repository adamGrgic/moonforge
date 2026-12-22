// What a word of the app's languages means, said to somebody learning: what it is, what its own line does with it, and what it holds now
// where the program is being gone through. Pure: what is known of the program is handed in.

import type { Language, Word } from './colours.ts';
import { wordsOf } from './colours.ts';
import type { Command } from './engine/recipe.ts';
import { REGISTERS } from './riscv.ts';

export interface Meaning {
  title: string;
  says: string;
  /** What this very line does. */
  here?: string;
  /** What it holds where the program is now. */
  now?: string;
}
/** What is known of the program the word is in; nothing of it has to be. */
export interface About {
  register?: (name: string) => { now?: number; uses?: string };
  label?: (name: string) => { line?: number; address?: number };
  command?: (id: string) => Command | null;
}

type Line = (...taken: string[]) => string;
/** A number added, said as a person would: less 1, and not plus minus 1. */
const plus = (a: string, n: string): string => (/^[-]/.test(n) ? `${a} − ${n.slice(1)}` : `${a} + ${n.replace(/^\+/, '')}`);
/** The place `4(sp)` is. */
const place = (said: string): string => {
  const [, by = '', of = ''] = /^([-+]?\w*)\((\w+)\)$/.exec(said) ?? [];
  if (!of) return said;
  return !by || Number(by) === 0 ? `the address in ${of}` : `the address ${plus(of, by)}`;
};
const loads = (bytes: string): Line => (d, at) => `${d} gets the ${bytes} at ${place(at!)}`;
const stores = (bytes: string): Line => (d, at) => `The ${bytes} at ${place(at!)} become ${d}`;
const goes = (how: string): Line => (a, b, to) => `To ${to} if ${a} is ${how} ${b}`;
const goesAt = (how: string): Line => (a, to) => `To ${to} if ${a} is ${how}`;
const sum = (sign: string): Line => (d, a, b) => `${d} becomes ${a} ${sign} ${b}`;
const shifted = (way: string): Line => (d, a, b) => `${d} becomes ${a} with its bits moved ${b} to the ${way}`;
const less: Line = (d, a, b) => `${d} becomes 1 if ${a} is less than ${b}, else 0`;

const BITS = 'Bit by bit: ';
/** Each instruction: a few words, what it does, and what a line of it does with what is written after it. */
const OPS: Readonly<Record<string, readonly [string, string, Line?]>> = {
  add: ['add', 'Adds two registers and keeps the sum in a third.', sum('+')],
  sub: ['subtract', 'Takes one register from another.', sum('−')],
  and: ['and', `${BITS}1 only where both are 1.`, sum('and')],
  or: ['or', `${BITS}1 where either is 1.`, sum('or')],
  xor: ['either, not both', `${BITS}1 where the two differ.`, sum('xor')],
  sll: ['shift left', 'Moves the bits to the left. Each place doubles the number.', shifted('left')],
  srl: ['shift right', 'Moves the bits to the right and fills up with 0. Each place halves a number that is not negative.', shifted('right')],
  sra: ['shift right, keeping the sign', 'Moves the bits to the right and fills up with copies of the first, so a negative number stays negative.', shifted('right')],
  slt: ['set if less than', 'Asks whether one number is less than another. The answer is 1 or 0.', less],
  sltu: ['set if less than, unsigned', 'As slt, with no number taken for negative.', less],
  addi: ['add a number', 'Adds a number written in the line to a register. To take away, the number is negative.', (d, a, n) => `${d} becomes ${plus(a!, n!)}`],
  andi: ['and with a number', `${BITS}1 only where both the register and the number are 1.`, sum('and')],
  ori: ['or with a number', `${BITS}1 where either the register or the number is 1.`, sum('or')],
  xori: ['either, not both, with a number', `${BITS}1 where the register and the number differ.`, sum('xor')],
  slti: ['set if less than a number', 'Asks whether a register is less than a number. The answer is 1 or 0.', less],
  sltiu: ['set if less than a number, unsigned', 'As slti, with no number taken for negative.', less],
  slli: ['shift left by a number', 'Moves the bits to the left. Each place doubles the number.', shifted('left')],
  srli: ['shift right by a number', 'Moves the bits to the right and fills up with 0.', shifted('right')],
  srai: ['shift right by a number, keeping the sign', 'Moves the bits to the right, and a negative number stays negative.', shifted('right')],
  lw: ['load word', 'Reads 4 bytes of memory, one whole number, into a register.', loads('4 bytes')],
  lh: ['load half', 'Reads 2 bytes of memory into a register. The number may be negative.', loads('2 bytes')],
  lhu: ['load half, unsigned', 'Reads 2 bytes of memory into a register, never as a negative number.', loads('2 bytes')],
  lb: ['load byte', 'Reads 1 byte of memory into a register. The number may be negative.', loads('byte')],
  lbu: ['load byte, unsigned', 'Reads 1 byte of memory into a register, never as a negative number.', loads('byte')],
  sw: ['store word', 'Writes a register to 4 bytes of memory. The register comes first in the line.', stores('4 bytes')],
  sh: ['store half', 'Writes the lower 2 bytes of a register to memory.', stores('2 bytes')],
  sb: ['store byte', 'Writes the lowest byte of a register to memory.', (d, at) => `The byte at ${place(at!)} becomes the lowest of ${d}`],
  beq: ['branch if equal', 'Jumps to a label if two registers are the same. If not, the next line runs.', goes('equal to')],
  bne: ['branch if not equal', 'Jumps to a label if two registers differ. If not, the next line runs.', goes('not equal to')],
  blt: ['branch if less than', 'Jumps to a label if the first register is less than the second.', goes('less than')],
  bge: ['branch if greater or equal', 'Jumps to a label if the first register is not less than the second.', goes('at least')],
  bltu: ['branch if less than, unsigned', 'As blt, with no number taken for negative.', goes('less than')],
  bgeu: ['branch if greater or equal, unsigned', 'As bge, with no number taken for negative.', goes('at least')],
  bgt: ['branch if greater than', 'Jumps to a label if the first register is greater than the second.', goes('greater than')],
  ble: ['branch if less or equal', 'Jumps to a label if the first register is not greater than the second.', goes('at most')],
  bgtu: ['branch if greater than, unsigned', 'As bgt, with no number taken for negative.', goes('greater than')],
  bleu: ['branch if less or equal, unsigned', 'As ble, with no number taken for negative.', goes('at most')],
  beqz: ['branch if zero', 'Jumps to a label if a register is 0. If not, the next line runs.', goesAt('0')],
  bnez: ['branch if not zero', 'Jumps to a label as long as a register is not 0. This is how a loop goes round.', goesAt('not 0')],
  bltz: ['branch if less than zero', 'Jumps to a label if a register is negative.', goesAt('less than 0')],
  bgez: ['branch if zero or more', 'Jumps to a label if a register is not negative.', goesAt('0 or more')],
  bgtz: ['branch if greater than zero', 'Jumps to a label if a register is more than 0.', goesAt('more than 0')],
  blez: ['branch if zero or less', 'Jumps to a label if a register is 0 or negative.', goesAt('0 or less')],
  j: ['jump', 'Always goes to a label.', (to) => `To ${to}`],
  jal: ['jump and link', 'Goes to a label, and keeps the address of the next line so that there is a way back.', (d, to) => `To ${to}, with the way back in ${d}`],
  jalr: ['jump and link, to an address in a register', 'Goes to an address that is worked out as the program runs, and keeps the way back.', (d, at) => `To ${place(at!)}, with the way back in ${d}`],
  jr: ['jump to a register', 'Goes to the address a register holds.', (a) => `To the address in ${a}`],
  call: ['call a function', 'Goes to a label and keeps the way back in ra. The function ends with ret.', (to) => `To ${to}, with the way back in ra`],
  ret: ['return', 'Goes back to where the function was called from: the address in ra.'],
  li: ['load immediate', 'Puts a number in a register. An immediate is a number written in the line itself.', (d, n) => `${d} becomes ${n}`],
  la: ['load address', 'Puts the address of a label in a register: where it is in memory, and not what is there.', (d, to) => `${d} becomes the address of ${to}`],
  mv: ['move', 'Copies one register to another. The first stays as it is.', (d, a) => `${d} becomes the same as ${a}`],
  nop: ['no operation', 'Does nothing, and takes one step over it.'],
  not: ['not', 'Turns every bit round: each 0 to 1 and each 1 to 0.', (d, a) => `${d} becomes ${a} with every bit turned round`],
  neg: ['negate', 'Changes the sign of a number.', (d, a) => `${d} becomes −${a}`],
  seqz: ['set if zero', 'Asks whether a register is 0. The answer is 1 or 0.', (d, a) => `${d} becomes 1 if ${a} is 0, else 0`],
  snez: ['set if not zero', 'Asks whether a register is anything but 0. The answer is 1 or 0.', (d, a) => `${d} becomes 1 if ${a} is not 0, else 0`],
  lui: ['load upper immediate', 'Puts a number in the upper 20 bits of a register, with the lower 12 all 0. li uses it for large numbers.', (d, n) => `${d} becomes ${n} × 4096`],
  auipc: ['add upper immediate to the place in the program', 'Works out an address from where this line is.', (d, n) => `${d} becomes the address of this line + ${n} × 4096`],
  ecall: ['call the system', 'Asks what the program runs on for something. Here it stops the program.'],
  ebreak: ['break', 'Stops for whoever is looking for a mistake. Here it stops the program.'],
  fence: ['fence', 'Puts what is done to memory in order where several processors share it. It does nothing here.'],
};

const DIRECTIVES: Readonly<Record<string, readonly [string, string]>> = {
  '.data': ['what is kept in memory', 'What follows is put in memory before the program begins.'],
  '.text': ['the instructions', 'What follows is the program itself.'],
  '.word': ['whole numbers', 'Puts numbers in memory, 4 bytes each, one after another.'],
  '.half': ['half words', 'Puts numbers in memory, 2 bytes each, one after another.'],
  '.byte': ['bytes', 'Puts numbers in memory, 1 byte each, one after another.'],
  '.zero': ['room', 'Keeps so many bytes of memory, all 0.'],
  '.globl': ['seen from outside', 'Lets other files use this label. It changes nothing here.'],
  '.global': ['seen from outside', 'Lets other files use this label. It changes nothing here.'],
  '.align': ['line up', 'Begins what follows at a round address. It changes nothing here.'],
};

/** The processor's own name of a register: `x5` is `t0`, and `fp` is `s0`. */
export const ownName = (name: string): string => {
  const said = name.toLowerCase();
  return said === 'fp' ? 's0' : /^x\d+$/.test(said) ? (REGISTERS[Number(said.slice(1))] ?? said) : said;
};
const KINDS: readonly (readonly [RegExp, string, string])[] = [
  [/^zero$/, 'always 0', 'It is 0 whatever is put in it.'],
  [/^ra$/, 'return address', 'Where to go back to as a function ends. call fills it and ret uses it.'],
  [/^sp$/, 'stack pointer', 'Where the stack ends now: the memory functions keep their own things in.'],
  [/^gp$/, 'global pointer', 'Points at what the whole program shares. It is best left alone.'],
  [/^tp$/, 'thread pointer', 'Points at what one thread has for itself. It is best left alone.'],
  [/^t\d$/, 'temporary', 'One of seven to use as you like. A function you call may change it.'],
  [/^s\d+$/, 'saved', 'One of twelve a function has to leave as it found them.'],
  [/^a\d$/, 'argument', 'One of eight that hand values to a function. The answer comes back in a0.'],
];

const number = (text: string): Meaning | null => {
  const n = Number(text.replace(/^[-+]/, '')) * (text.startsWith('-') ? -1 : 1);
  const tens = /^[-+]?\d+$/.test(text);
  if (!Number.isInteger(n) || (tens && n >= 0 && n < 10) || Math.abs(n) > 2 ** 32) return null;
  const bits = n >>> 0;
  return { title: text, says: `${tens ? '' : `${n} in tens. `}${tens || !/x/i.test(text) ? `0x${bits.toString(16).toUpperCase()} in hex. ` : ''}${/b/i.test(text.slice(0, 3)) && !/x/i.test(text) ? '' : `${bits.toString(2)} in binary.`}`.trim() };
};

function assembly(line: string, word: Word, about: About): Meaning | null {
  const text = line.slice(word.from, word.to);
  if (word.sort === 'number') return number(text);
  if (word.sort === 'directive') {
    const known = DIRECTIVES[text.toLowerCase()];
    return known ? { title: `${text}: ${known[0]}`, says: known[1] } : null;
  }
  if (word.sort === 'register') {
    const name = ownName(text);
    const [, what, says] = KINDS.find(([is]) => is.test(name)) ?? [];
    if (!what || !says) return null;
    const { now, uses } = about.register?.(name) ?? {};
    return { title: `${text}${name === text.toLowerCase() ? '' : `, which is ${name}`}: ${what}`, says: uses ? `Here: ${uses}. ${says}` : says, ...(now === undefined ? {} : { now: String(now) }) };
  }
  if (word.sort === 'label') {
    const { line: at, address } = about.label?.(text) ?? {};
    if (address !== undefined) return { title: `${text}: a place in memory`, says: 'A name for an address, so that it need not be written as a number.', now: `address ${address}` };
    return { title: `${text}: a label`, says: `A name for a place in the program, to jump to.${at ? ` It is on line ${at}.` : ''}` };
  }
  if (word.sort !== 'op' && word.sort !== 'jump') return null;
  const known = OPS[text.toLowerCase()];
  if (!known) return null;
  const after = line.slice(word.to).replace(/(#|\/\/).*$/, '').split(',').map((one) => one.trim()).filter(Boolean);
  const here = known[2] && after.length === known[2].length ? known[2](...after) : undefined;
  return { title: `${text}: ${known[0]}`, says: known[1], ...(here ? { here } : {}) };
}

/** The words of a shader: types, what steers it, what it works out, and what Moonforge gives it. */
const SHADER: Readonly<Record<string, readonly [string, string]>> = {
  void: ['nothing', 'A function that gives nothing back.'], bool: ['yes or no', 'It is true or false.'], int: ['a whole number', 'With no point in it.'], uint: ['a whole number, never negative', 'With no point in it and no sign.'],
  float: ['a number with a point', 'It is written with one, such as 1.0.'],
  vec2: ['two numbers', 'A place, for one: .x is across and .y is up.'], vec3: ['three numbers', 'A colour, for one: .r, .g and .b, each from 0 to 1.'], vec4: ['four numbers', 'A colour and how solid it is, for one: .rgb and .a.'],
  ivec2: ['two whole numbers', 'As vec2, with no point.'], ivec3: ['three whole numbers', 'As vec3, with no point.'], ivec4: ['four whole numbers', 'As vec4, with no point.'],
  uvec2: ['two whole numbers, never negative', 'As ivec2, with no sign.'], uvec3: ['three whole numbers, never negative', 'As ivec3, with no sign.'], uvec4: ['four whole numbers, never negative', 'As ivec4, with no sign.'],
  bvec2: ['two answers, yes or no', 'What comparing two vec2 part by part gives.'], bvec3: ['three answers, yes or no', 'What comparing two vec3 part by part gives.'], bvec4: ['four answers, yes or no', 'What comparing two vec4 part by part gives.'],
  mat2: ['a table of 2 by 2', 'Multiplied with a vec2 it turns, stretches or leans it.'], mat3: ['a table of 3 by 3', 'Multiplied with a vec3 it turns or stretches it.'], mat4: ['a table of 4 by 4', 'Multiplied with a vec4 it turns, stretches and moves it.'],
  sampler2D: ['a picture to read from', 'texture() reads the colour at a place in it.'],
  const: ['never changes', 'A name whose value stays as it is first said.'], in: ['handed in', 'The function gets a copy of it. This is so where nothing is said.'], out: ['handed back', 'The function fills it, for whoever called it.'], inout: ['handed in and back', 'The function gets it, and what it makes of it is kept.'],
  uniform: ['the same for every dot', 'A value the program outside sets.'], struct: ['several values under one name', 'Its parts are read with a point, as in light.colour.'],
  highp: ['exact', 'Numbers are kept as exactly as they can be.'], mediump: ['less exact', 'Numbers are kept less exactly, which can be faster.'], lowp: ['rough', 'Numbers are kept roughly, which is enough for a colour.'], precision: ['how exact', 'Says how exactly numbers are kept from here on.'],
  if: ['only if', 'What follows runs only where this is true.'], else: ['if not', 'What runs where the if before it was not true.'], for: ['a loop that counts', 'How it begins, how long it goes on, and what changes each time round.'], while: ['a loop', 'It goes round as long as this is true.'], do: ['a loop that runs at least once', 'It is asked at its end whether it goes round again.'],
  switch: ['one of several', 'Goes to the case that fits.'], case: ['one way of a switch', 'Runs where the value is this one.'], default: ['every other way of a switch', 'Runs where no case fits.'], break: ['out of the loop', 'Leaves the loop or the switch at once.'], continue: ['the next time round', 'Leaves out the rest of the loop this time.'],
  return: ['give back', 'Ends the function, and what follows is its answer.'], discard: ['no dot', 'This dot is left as it was.'],
  radians: ['degrees to radians', 'Half a turn is 180 degrees, or 3.14159 radians.'], degrees: ['radians to degrees', 'The other way round from radians().'],
  sin: ['a wave from −1 to 1', 'It begins at 0, and comes round every 6.283.'], cos: ['a wave from −1 to 1', 'It begins at 1, and comes round every 6.283.'], tan: ['sine over cosine', 'How steep an angle is.'],
  asin: ['the angle a sine is of', 'The other way round from sin().'], acos: ['the angle a cosine is of', 'The other way round from cos().'], atan: ['an angle', 'With y and x it is the direction to a place, from −3.14 to 3.14.'],
  sinh: ['hyperbolic sine', 'It grows quickly to both sides, below 0 on the left.'], cosh: ['hyperbolic cosine', 'The shape of a chain that hangs.'], tanh: ['a soft step', 'From −1 to 1, and it never quite gets to either.'],
  pow: ['to the power of', 'pow(x, 2.0) is x times x. On a brightness it makes the dark darker.'], exp: ['e to the power of', 'It grows faster the further it goes. With a minus it dies away.'], log: ['natural logarithm', 'The other way round from exp().'], exp2: ['2 to the power of', 'It doubles with each 1.'], log2: ['how many doublings', 'The other way round from exp2().'],
  sqrt: ['square root', 'The number that times itself gives this.'], inversesqrt: ['one over the square root', 'It is quicker than working out the two.'],
  abs: ['without its sign', 'abs(-2.0) is 2.0. It folds a picture at 0.'], sign: ['which side of 0', '−1, 0 or 1.'], floor: ['down to a whole number', 'floor(2.7) is 2.0.'], trunc: ['without what is after the point', 'trunc(-2.7) is −2.0.'], round: ['the nearest whole number', 'round(2.7) is 3.0.'], ceil: ['up to a whole number', 'ceil(2.1) is 3.0.'],
  fract: ['what is after the point', 'fract(2.7) is 0.7. It makes a picture repeat.'], mod: ['what is left over', 'mod(7.0, 3.0) is 1.0. It makes a picture repeat.'],
  min: ['the smaller of two', 'min(a, b) joins two shapes, where they are distances.'], max: ['the larger of two', 'max(a, b) keeps where two shapes overlap, where they are distances.'], clamp: ['kept within', 'clamp(x, 0.0, 1.0) is x, and never below 0 or above 1.'],
  mix: ['between two', 'mix(a, b, 0.0) is a, mix(a, b, 1.0) is b, and 0.5 is half way.'], step: ['a hard edge', 'step(edge, x) is 0 below the edge and 1 from it on.'], smoothstep: ['a soft edge', 'smoothstep(a, b, x) goes smoothly from 0 at a to 1 at b.'],
  length: ['how long', 'length(p) is how far p is from the middle.'], distance: ['how far apart', 'distance(a, b) is length(a - b).'], dot: ['how much two point the same way', '1 the same way, 0 at a right angle, −1 the other way, where both are 1 long.'], cross: ['at right angles to both', 'Of two vec3, a third that stands upright on them.'],
  normalize: ['the same way, 1 long', 'Keeps where it points and not how far.'], faceforward: ['turned to face', 'Turns a direction round where it points away.'], reflect: ['bounced off', 'The way a ray goes on from a mirror.'], refract: ['bent', 'The way a ray goes on into glass or water.'],
  texture: ['the colour of a picture at a place', 'The place goes from 0 to 1 each way.'], texelFetch: ['one dot of a picture', 'The place is counted in dots.'],
  dFdx: ['how it changes across', 'The difference to the dot beside this one.'], dFdy: ['how it changes up', 'The difference to the dot over this one.'], fwidth: ['how much it changes here', 'Across and up together. It makes an edge as soft as one dot.'],
  any: ['is one of them true', 'Of a bvec.'], all: ['are they all true', 'Of a bvec.'], not: ['each turned round', 'Of a bvec.'], lessThan: ['less, part by part', 'Gives a bvec.'], greaterThan: ['greater, part by part', 'Gives a bvec.'], equal: ['the same, part by part', 'Gives a bvec.'],
  matrixCompMult: ['multiplied part by part', 'Each place of one table with the same place of the other.'], transpose: ['rows for columns', 'A table turned over its slanted line.'], inverse: ['what undoes it', 'A table that takes back what this one does.'], determinant: ['how much it stretches', 'By how much a table makes areas larger.'],
  isnan: ['is it no number', 'True where something could not be worked out, such as 0.0 / 0.0.'], isinf: ['is it without end', 'True where it is too large to be written.'],
  time: ['seconds since it began', 'Given by Moonforge. It is what makes a picture move.'], size: ['your slider', 'Given by Moonforge, from 0 to 1.'], glow: ['your slider', 'Given by Moonforge, from 0 to 1.'],
  picture: ['the recipe’s picture', 'picture(p) is its colour at p. Given by Moonforge.'], pixel: ['one dot of the recipe’s picture', 'How far one is from the next. Given by Moonforge.'], colour: ['what is asked of every dot', 'Moonforge runs this for each dot, with where it is. What it gives back is the dot’s colour.'],
};

function recipe(line: string, word: Word, about: About): Meaning | null {
  const first = wordsOf('recipe', line).find((one) => one.sort === 'op');
  const command = first ? about.command?.(line.slice(first.from, first.to)) : null;
  if (!command) return null;
  if (word === first || word.sort === 'op') return { title: command.title, says: command.summary, ...(command.params.length ? { here: `Takes ${command.params.map((one) => one.name).join(', ')}` } : {}) };
  // What is after an = belongs to the name before it.
  const name = word.sort === 'name' ? line.slice(word.from, word.to) : /([A-Za-z_][\w-]*)=\S*$/.exec(line.slice(0, word.to))?.[1];
  const one = command.params.find((each) => each.name === name);
  if (!one || word.sort === 'comment') return null;
  const says = one.type === 'choice' ? `One of ${(one.of ?? []).join(', ')}.` : one.type === 'bool' ? 'true or false.' : one.type === 'colour' ? 'A colour, as #rrggbb.' : one.type === 'curve' ? 'Places of a curve: in,out;in,out, each from 0 to 1.' : one.min !== undefined && one.max !== undefined ? `From ${one.min} to ${one.max}.` : one.type === 'scalar' ? 'A number.' : 'Words.';
  const usual = ['number', 'boolean', 'string'].includes(typeof one.default) && one.default !== '' ? ` It is ${String(one.default)} where nothing is said.` : '';
  return { title: one.label.toLowerCase() === one.name.toLowerCase() ? one.name : `${one.name}: ${one.label}`, says: says + usual };
}

/** The words of a compiler's own language. */
const IR: Readonly<Record<string, readonly [string, string]>> = {
  define: ['a function', 'What it gives back, its name, and what it is given. Its blocks stand between the braces.'], declare: ['a function that is elsewhere', 'Only what it is called and what it takes.'],
  ret: ['give back', 'The function ends here, with this value.'], br: ['go to another block', 'With one label it always goes there. With a value of one bit and two labels: the first where it is 1, else the second.'], switch: ['go by a number', 'A label for each number, and one for all others.'], unreachable: ['nobody comes here', 'A promise, which the compiler builds on.'],
  call: ['use a function', 'Goes there, and comes back with what it gives.'],
  add: ['a + b', 'Whole numbers.'], sub: ['a − b', 'Whole numbers.'], mul: ['a × b', 'Whole numbers.'], sdiv: ['a ÷ b, without what is left', 'The s says that the numbers may be below 0.'], udiv: ['a ÷ b, never below 0', 'The u says unsigned.'], srem: ['what is left over', '7 srem 3 is 1.'], urem: ['what is left over, never below 0', 'The u says unsigned.'],
  shl: ['shift left', 'Each place doubles the number.'], lshr: ['shift right, zeros come in', 'Each place halves it.'], ashr: ['shift right, the sign stays', 'Each place halves it, rounded down.'], and: ['and, bit by bit', '1 where both are 1.'], or: ['or, bit by bit', '1 where either is 1.'], xor: ['one or the other, bit by bit', '1 where they differ.'],
  fadd: ['a + b', 'Numbers with a point.'], fsub: ['a − b', 'Numbers with a point.'], fmul: ['a × b', 'Numbers with a point.'], fdiv: ['a ÷ b', 'Numbers with a point.'],
  icmp: ['compare whole numbers', 'Gives one bit: 1 for yes.'], fcmp: ['compare numbers with a point', 'Gives one bit: 1 for yes.'], select: ['one of two, without going anywhere', 'The first where the bit is 1, else the second.'],
  phi: ['which way did we come?', 'For each block that leads here, the value to take. It is how a name that may be given once has another value each time round.'],
  alloca: ['a place in memory', 'Good until the function ends. Gives its address.'], load: ['read from memory', 'The type, then the address.'], store: ['write to memory', 'The value, then the address.'], getelementptr: ['work out an address', 'From a first address, so many things on. It reads nothing.'],
  zext: ['make it wider with zeros', 'For numbers that are never below 0.'], sext: ['make it wider, the sign stays', 'For numbers that may be below 0.'], trunc: ['make it narrower', 'The upper bits are lost.'], sitofp: ['from whole to a point', 'i32 3 becomes 3.0.'], fptosi: ['from a point to whole', 'What is after the point is lost.'],
  i1: ['one bit', 'Yes or no.'], i8: ['eight bits', 'A byte, or a letter.'], i32: ['32 bits', 'A whole number, int in C.'], i64: ['64 bits', 'A large whole number, or an address.'], float: ['32 bits with a point', 'About seven digits.'], double: ['64 bits with a point', 'About sixteen digits.'], ptr: ['an address', 'It does not say of what.'], void: ['nothing', 'The function gives nothing back.'],
  nsw: ['never too large', 'A promise that the result fits, with its sign. The compiler builds on it: x + 1 > x is then always so.'], nuw: ['never too large, unsigned', 'A promise that the result fits.'], inbounds: ['inside the thing', 'A promise that the address stays within it.'],
  eq: ['equal', ''], ne: ['not equal', ''], slt: ['less, with the sign', ''], sle: ['less or equal, with the sign', ''], sgt: ['greater, with the sign', ''], sge: ['greater or equal, with the sign', ''], ult: ['less, never below 0', ''], ugt: ['greater, never below 0', ''], olt: ['less', 'And neither is nothing that can be worked out.'], ogt: ['greater', 'And neither is nothing that can be worked out.'],
  global: ['there for the whole run', 'Its name is the address.'], constant: ['there for the whole run, and never changed', 'Its name is the address.'], label: ['the name of a block', ''], align: ['its address can be divided by this', ''], to: ['into this type', ''],
};

/** What a word of a line means, where there is something to say of it. */
export function meaningOf(language: Language, line: string, word: Word, about: About = {}): Meaning | null {
  if (word.sort === 'comment' || word.sort === 'text' && language !== 'recipe') return null;
  if (language === 'assembly') return assembly(line, word, about);
  if (language === 'recipe') return recipe(line, word, about);
  const text = line.slice(word.from, word.to);
  if (language === 'ir') {
    const says = Object.hasOwn(IR, text) ? IR[text] : undefined;
    if (says) return { title: `${text}: ${says[0]}`, says: says[1] };
    return word.sort === 'register' ? { title: `${text}: a value`, says: 'It is given once, and never changed. % says that it is the function’s own.' } : word.sort === 'name' ? { title: `${text}: known everywhere`, says: '@ says that it is of the whole program: a function, or something in memory.' } : null;
  }
  const known = Object.hasOwn(SHADER, text) ? SHADER[text] : undefined;
  return known && word.sort !== 'number' ? { title: `${text}: ${known[0]}`, says: known[1] } : null;
}
