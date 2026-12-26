// A small RISC-V processor and its assembler, pure: the 32-bit base instructions (RV32I, forty of them) and the short forms
// people write. It keeps to moonglass's contract for simulations (`core/simulation.ts`): a step takes a state and answers the
// next one, changing nothing, so a program goes back as exactly as it goes forward.
//
// A program is kept as instructions read from its lines, not as the bits a real processor is given. Its data lies in a
// memory of its own, 1,000 bytes from address 1,000, so that an address is easy to read and a wrong one is easy to tell.

import type { CodeProblem } from '../../moonglass/src/core/code.ts';
import type { SimModel } from '../../moonglass/src/core/simulation.ts';

export const REGISTERS = ['zero', 'ra', 'sp', 'gp', 'tp', 't0', 't1', 't2', 's0', 's1', 'a0', 'a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11', 't3', 't4', 't5', 't6'] as const;
export const MEMORY_FROM = 1000;
export const MEMORY_SIZE = 1000;
const MOST_INSTRUCTIONS = 250;

/** One instruction: `rd` is written, `rs1` and `rs2` are read, `imm` is the number in it (a distance, where it jumps). */
export interface Instruction {
  op: string;
  rd: number;
  rs1: number;
  rs2: number;
  imm: number;
  /** The line it was written on, the first being 1. */
  line: number;
  /** The label it jumps to, where one was written. */
  to?: string;
}

export interface Program {
  instructions: readonly Instruction[];
  /** The memory as the program begins. */
  data: Uint8Array;
  /** Each label of the data, with its address. */
  named: ReadonlyMap<string, number>;
  /** How many bytes of the memory are taken by data: what goes on from this puts its own after them. */
  filled: number;
}

/** What a program goes on from: the one before it, and where that ended. */
export interface Before {
  program: Program;
  end: Machine;
}

export interface Machine {
  /** Where it is: the address of the instruction that runs next, four for each. */
  pc: number;
  registers: readonly number[];
  memory: Uint8Array;
  steps: number;
  /** Why it stopped for good, in a sentence; null while it can go on. */
  stopped: string | null;
  /** Whether it stopped because something was wrong. */
  failed: boolean;
}

const R = ['add', 'sub', 'and', 'or', 'xor', 'sll', 'srl', 'sra', 'slt', 'sltu'];
const I = ['addi', 'andi', 'ori', 'xori', 'slti', 'sltiu'];
const SHIFT = ['slli', 'srli', 'srai'];
const LOAD = ['lw', 'lh', 'lhu', 'lb', 'lbu'];
const STORE = ['sw', 'sh', 'sb'];
const BRANCH = ['beq', 'bne', 'blt', 'bge', 'bltu', 'bgeu'];
/** Every instruction of the base set. */
export const BASE: readonly string[] = [...R, ...I, ...SHIFT, ...LOAD, ...STORE, ...BRANCH, 'lui', 'auipc', 'jal', 'jalr', 'ecall', 'ebreak', 'fence'];
/** The short forms, each with what is written after it. */
const SHORT: Readonly<Record<string, string>> = {
  li: 'rn', la: 'ra', mv: 'rr', nop: '', not: 'rr', neg: 'rr', seqz: 'rr', snez: 'rr', j: 'a', jr: 'r', call: 'a', ret: '',
  beqz: 'ra', bnez: 'ra', blez: 'ra', bgez: 'ra', bltz: 'ra', bgtz: 'ra', bgt: 'rra', ble: 'rra', bgtu: 'rra', bleu: 'rra',
};
/** What is written after each: r a register, n a number, a a label, m a place in memory such as `4(sp)`. */
const SHAPE: Readonly<Record<string, string>> = {
  ...Object.fromEntries(R.map((op) => [op, 'rrr'])),
  ...Object.fromEntries([...I, ...SHIFT].map((op) => [op, 'rrn'])),
  ...Object.fromEntries([...LOAD, ...STORE].map((op) => [op, 'rm'])),
  ...Object.fromEntries(BRANCH.map((op) => [op, 'rra'])),
  lui: 'rn', auipc: 'rn', jal: 'ra', jalr: 'rm', ecall: '', ebreak: '', fence: '', ...SHORT,
};
/** The directives the assembler knows. */
const DIRECTIVES: readonly string[] = ['.data', '.text', '.globl', '.global', '.align', '.word', '.half', '.byte', '.zero'];
/** What is written with nothing after it. */
const ALONE = Object.keys(SHAPE).filter((op) => !SHAPE[op]);
const SAID: Readonly<Record<string, string>> = { r: 'a register', n: 'a number', a: 'a label', m: 'a place in memory such as 0(t0)' };

const registerOf = (word: string): number => {
  if (word === 'fp') return 8;
  const named = (REGISTERS as readonly string[]).indexOf(word);
  if (named >= 0) return named;
  const at = /^x(\d{1,2})$/.exec(word);
  return at && Number(at[1]) < 32 ? Number(at[1]) : -1;
};
/** What is said of a register written in capitals, which the assembler does not take. */
const small = (word: string): string => `Registers are written in small letters: write ${word.toLowerCase()}.`;
const numberOf = (word: string): number => (/^[-+]?(\d+|0x[\da-f]+|0b[01]+)$/i.test(word) ? (word.startsWith('-') ? -Number(word.slice(1)) : Number(word.replace(/^\+/, ''))) : Number.NaN);

interface Word {
  text: string;
  /** Its first letter's place in the line, the first being 1. */
  from: number;
}

/** A mistake at some letters of a line. */
class Wrong extends Error {
  readonly at: Word | null;
  constructor(says: string, at: Word | null = null) {
    super(says);
    this.at = at;
  }
}

/** The nearest word that is known, where one is near enough to have been meant: a letter wrong, left out or put in, or two in
 *  words of five letters or more. Two of four is another word altogether, as `push` is to `sh`. */
function near(word: string, known: readonly string[]): string {
  const far = (a: string, b: string): number => {
    let row = Array.from({ length: b.length + 1 }, (_, k) => k);
    for (let i = 1; i <= a.length; i += 1) {
      const next = [i];
      for (let j = 1; j <= b.length; j += 1) next.push(Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1)));
      row = next;
    }
    return row[b.length]!;
  };
  const best = [...known].sort((a, b) => far(word, a) - far(word, b))[0];
  return best && far(word, best) <= (Math.min(word.length, best.length) > 4 ? 2 : 1) ? ` Did you mean ${best}?` : '';
}

const within = (n: number, least: number, most: number, at: Word, why: string) => {
  if (n < least || n > most) throw new Wrong(`${at.text} does not fit: ${why} from ${least} to ${most}.`, at);
};

/** What `li` comes to: one instruction for a small number, two for a large one. */
function loaded(rd: number, n: number, line: number): Instruction[] {
  if (n >= -2048 && n <= 2047) return [{ op: 'addi', rd, rs1: 0, rs2: 0, imm: n, line }];
  const low = (n << 20) >> 20;
  const high = ((n - low) >>> 12) & 0xfffff;
  const lui = { op: 'lui', rd, rs1: 0, rs2: 0, imm: high, line };
  return low ? [lui, { op: 'addi', rd, rs1: rd, rs2: 0, imm: low, line }] : [lui];
}

/** Reads a program. What cannot be read is said, each on its line; a program with something wrong has nothing to run. One that goes
 *  on from another finds its memory as that left it, and its data by the names given there; its own names come first. */
export function assemble(text: string, before: Before | null = null): { program: Program | null; problems: CodeProblem[] } {
  const problems: CodeProblem[] = [];
  const data = before ? before.end.memory.slice() : new Uint8Array(MEMORY_SIZE);
  const named = new Map(before?.program.named);
  const own = new Set<string>();
  const places = new Map<string, number>();
  const jumps: { instruction: Instruction; at: number; label: Word }[] = [];
  const addresses: { instruction: Instruction; label: Word }[] = [];
  const instructions: Instruction[] = [];
  let inData = false;
  let filled = before?.program.filled ?? 0;

  const read = (written: string, line: number) => {
    let words = written.replace(/(#|\/\/).*$/, '');
    let from = 1;
    for (let label = /^(\s*)([A-Za-z_.][\w.]*)\s*:/.exec(words); label; label = /^(\s*)([A-Za-z_.][\w.]*)\s*:/.exec(words)) {
      const name = { text: label[2]!, from: from + label[1]!.length };
      if (own.has(name.text)) throw new Wrong(`There are two labels called ${name.text}. Give one another name.`, name);
      own.add(name.text);
      if (inData) named.set(name.text, MEMORY_FROM + filled);
      else places.set(name.text, instructions.length * 4);
      words = words.slice(label[0].length);
      from += label[0].length;
    }
    // A directive that is not known is said first, whatever it holds, as .string "a; b" would be.
    const directive = /^\s*(\.[^\s,;]*)/.exec(words)?.[1]?.toLowerCase();
    const semicolon = directive && !DIRECTIVES.includes(directive) ? -1 : words.indexOf(';');
    if (semicolon >= 0) {
      const after = words.slice(semicolon + 1).trim();
      const next = /^[^\s,;]*/.exec(after)![0].toLowerCase();
      // In many assemblers ; begins a note: where no instruction, label or directive follows it, it most likely was one.
      const another = SHAPE[next] !== undefined || DIRECTIVES.includes(next) || /^[A-Za-z_.][\w.]*\s*:/.test(after);
      throw new Wrong(
        !after ? 'A line ends an instruction by itself: leave out the ;.' : another ? 'One instruction on a line: put what comes after ; on a line of its own.' : 'A note begins with #: write # in place of the ;.',
        { text: ';', from: from + semicolon },
      );
    }
    const all: Word[] = [...words.matchAll(/-?\w*\([^)]*\)|[^\s,]+/g)].map((one) => ({ text: one[0], from: from + one.index }));
    const first = all.shift();
    if (!first) return;
    const op = first.text.toLowerCase();
    if (op.startsWith('.')) return direct(op, first, all);
    // A name that is no instruction, with an instruction after it or nothing at all, is most likely a label without its colon. It is
    // taken as one, so that what jumps to it is not marked as well.
    if (SHAPE[op] === undefined && /^[A-Za-z_][\w.]*$/.test(first.text) && !own.has(first.text)) {
      const next = all[0];
      const before = next && (next.text.startsWith('.') || SHAPE[next.text.toLowerCase()] !== undefined);
      if (before || (!next && !near(op, ALONE))) {
        own.add(first.text);
        if (inData) named.set(first.text, MEMORY_FROM + filled);
        else places.set(first.text, instructions.length * 4);
        throw new Wrong(`${before ? '' : `There is no instruction called ${first.text}. `}A label ends with a colon: put one after ${first.text}.`, first);
      }
    }
    if (inData) throw new Wrong('This is among the data. Write .text on a line of its own before the instructions.', first);
    const shape = SHAPE[op];
    // What is guessed takes something after it where something was written, and nothing where nothing was: pop t0 is not nop.
    if (shape === undefined) throw new Wrong(`There is no instruction called ${first.text}.${near(op, all.length ? Object.keys(SHAPE).filter((one) => SHAPE[one]) : ALONE)}`, first);
    if (all.length !== shape.length && !(op === 'jal' && all.length === 1) && !(op === 'jalr' && all.length === 1))
      throw new Wrong(shape ? `${op} takes ${[...shape].map((one) => SAID[one]).join(', then ')}.` : `${op} takes nothing after it.`, all[shape.length] ?? first);
    const register = (at: number) => {
      const word = all[at]!;
      const n = registerOf(word.text);
      if (n < 0 && registerOf(word.text.toLowerCase()) >= 0) throw new Wrong(small(word.text), word);
      if (n < 0) throw new Wrong(Number.isNaN(numberOf(word.text)) ? `${word.text} is not a register. There are t0 to t6, s0 to s11, a0 to a7, sp, ra and zero.` : `${word.text} is a number, and ${op} wants a register here.${op === 'add' && at === 2 ? ' To add a number, write addi.' : op === 'mv' && at === 1 ? ' To put a number in, write li.' : ''}`, word);
      return n;
    };
    const number = (at: number) => {
      const word = all[at]!;
      const n = numberOf(word.text);
      if (Number.isNaN(n)) throw new Wrong(registerOf(word.text) >= 0 ? `${word.text} is a register, and ${op} wants a number here.${op === 'addi' ? ' To add a register, write add.' : ''}` : `${word.text} is not a number.`, word);
      return n;
    };
    const put = (one: Partial<Instruction> & { op: string }): Instruction => {
      const made = { rd: 0, rs1: 0, rs2: 0, imm: 0, line, ...one };
      instructions.push(made);
      return made;
    };
    const jump = (one: Partial<Instruction> & { op: string }, label: number) => {
      const word = all[label]!;
      const at = instructions.length * 4;
      jumps.push({ instruction: put({ ...one, to: word.text }), at, label: word });
    };
    const place = (at: number): [number, number] => {
      const word = all[at]!;
      const match = /^([-+]?\w*)\(\s*(\w+)\s*\)$/.exec(word.text);
      const base = match ? registerOf(match[2]!) : -1;
      const off = match ? (match[1] ? numberOf(match[1]) : 0) : Number.NaN;
      if (match && base < 0 && registerOf(match[2]!.toLowerCase()) >= 0) throw new Wrong(small(match[2]!), word);
      if (base < 0 || Number.isNaN(off)) throw new Wrong(`${word.text} is not a place in memory. Write a distance and a register, such as 0(t0).`, word);
      within(off, -2048, 2047, word, 'a distance is');
      return [off, base];
    };
    if (R.includes(op)) put({ op, rd: register(0), rs1: register(1), rs2: register(2) });
    else if (I.includes(op)) {
      const imm = number(2);
      within(imm, -2048, 2047, all[2]!, 'the number in an instruction is');
      put({ op, rd: register(0), rs1: register(1), imm });
    } else if (SHIFT.includes(op)) {
      const imm = number(2);
      within(imm, 0, 31, all[2]!, 'a number moves by');
      put({ op, rd: register(0), rs1: register(1), imm });
    } else if (LOAD.includes(op)) {
      const [imm, rs1] = place(1);
      put({ op, rd: register(0), rs1, imm });
    } else if (STORE.includes(op)) {
      const [imm, rs1] = place(1);
      put({ op, rs2: register(0), rs1, imm });
    } else if (BRANCH.includes(op)) jump({ op, rs1: register(0), rs2: register(1) }, 2);
    else if (op === 'lui' || op === 'auipc') {
      const imm = number(1);
      within(imm, 0, 0xfffff, all[1]!, `${op} takes a number`);
      put({ op, rd: register(0), imm });
    } else if (op === 'jal') all.length === 1 ? jump({ op, rd: 1 }, 0) : jump({ op, rd: register(0) }, 1);
    else if (op === 'jalr') {
      if (all.length === 1) put({ op, rd: 1, rs1: register(0) });
      else {
        const [imm, rs1] = place(1);
        put({ op, rd: register(0), rs1, imm });
      }
    } else if (op === 'ecall' || op === 'ebreak' || op === 'fence') put({ op });
    else if (op === 'li') {
      const n = number(1);
      within(n, -2147483648, 4294967295, all[1]!, 'a register holds numbers');
      for (const one of loaded(register(0), n | 0, line)) put(one);
    } else if (op === 'la') addresses.push({ instruction: put({ op: 'addi', rd: register(0), to: all[1]!.text }), label: all[1]! });
    else if (op === 'mv') put({ op: 'addi', rd: register(0), rs1: register(1) });
    else if (op === 'nop') put({ op: 'addi' });
    else if (op === 'not') put({ op: 'xori', rd: register(0), rs1: register(1), imm: -1 });
    else if (op === 'neg') put({ op: 'sub', rd: register(0), rs2: register(1) });
    else if (op === 'seqz') put({ op: 'sltiu', rd: register(0), rs1: register(1), imm: 1 });
    else if (op === 'snez') put({ op: 'sltu', rd: register(0), rs2: register(1) });
    else if (op === 'j') jump({ op: 'jal', rd: 0 }, 0);
    else if (op === 'call') jump({ op: 'jal', rd: 1 }, 0);
    else if (op === 'jr') put({ op: 'jalr', rs1: register(0) });
    else if (op === 'ret') put({ op: 'jalr', rs1: 1 });
    else if (op === 'beqz') jump({ op: 'beq', rs1: register(0) }, 1);
    else if (op === 'bnez') jump({ op: 'bne', rs1: register(0) }, 1);
    else if (op === 'bltz') jump({ op: 'blt', rs1: register(0) }, 1);
    else if (op === 'bgez') jump({ op: 'bge', rs1: register(0) }, 1);
    else if (op === 'bgtz') jump({ op: 'blt', rs2: register(0) }, 1);
    else if (op === 'blez') jump({ op: 'bge', rs2: register(0) }, 1);
    else if (op === 'bgt' || op === 'bgtu') jump({ op: op === 'bgt' ? 'blt' : 'bltu', rs1: register(1), rs2: register(0) }, 2);
    else if (op === 'ble' || op === 'bleu') jump({ op: op === 'ble' ? 'bge' : 'bgeu', rs1: register(1), rs2: register(0) }, 2);
  };

  const direct = (op: string, first: Word, all: readonly Word[]) => {
    if (op === '.data' || op === '.text') return void (inData = op === '.data');
    if (op === '.globl' || op === '.global' || op === '.align') return;
    const size = { '.word': 4, '.half': 2, '.byte': 1 }[op];
    if (!size && op !== '.zero') throw new Wrong(`${first.text} is not known here. There are .data, .text, .word, .half, .byte and .zero.`, first);
    if (!inData) throw new Wrong('Write .data on a line of its own before what is kept in memory.', first);
    if (!all.length) throw new Wrong(`${op} takes a number after it.`, first);
    if (size && filled % size) throw new Wrong(`This would begin at ${MEMORY_FROM + filled}, and ${op} has to begin at a multiple of ${size}. Put it before the smaller ones.`, first);
    for (const word of all) {
      const n = numberOf(word.text);
      if (Number.isNaN(n)) throw new Wrong(`${word.text} is not a number.`, word);
      if (size) within(n, -(2 ** (size * 8 - 1)), 2 ** (size * 8) - 1, word, `${op} holds numbers`);
      const take = size ?? n;
      if (take < 0 || filled + take > MEMORY_SIZE) throw new Wrong(`There is no room for this: the memory holds ${MEMORY_SIZE} bytes.`, word);
      if (size) for (let k = 0; k < size; k += 1) data[filled + k] = (n >> (8 * k)) & 255;
      filled += take;
    }
  };

  text.split('\n').forEach((written, at) => {
    try {
      read(written, at + 1);
    } catch (error) {
      if (!(error instanceof Wrong)) throw error;
      problems.push({ line: at + 1, ...(error.at ? { from: error.at.from, to: error.at.from + error.at.text.length } : {}), says: error.message });
    }
  });
  const missing = (label: Word, line: number, known: readonly string[]) => problems.push({ line, from: label.from, to: label.from + label.text.length, says: `There is no label called ${label.text}.${near(label.text, known) || ` Write ${label.text}: where it should go.`}` });
  for (const { instruction, at, label } of jumps) {
    const to = places.get(label.text);
    if (to === undefined) missing(label, instruction.line, [...places.keys()]);
    else instruction.imm = to - at;
  }
  for (const { instruction, label } of addresses) {
    const to = named.get(label.text);
    if (to === undefined) missing(label, instruction.line, [...named.keys()]);
    else instruction.imm = to;
  }
  if (instructions.length > MOST_INSTRUCTIONS) problems.push({ line: instructions[MOST_INSTRUCTIONS]!.line, says: `A program here has at most ${MOST_INSTRUCTIONS} instructions.` });
  problems.sort((a, b) => a.line - b.line);
  return { program: problems.length ? null : { instructions, data, named, filled }, problems };
}

export const begun = (program: Program, before: Before | null = null): Machine => ({
  pc: 0,
  registers: before?.end.registers ?? REGISTERS.map((name) => (name === 'sp' ? MEMORY_FROM + MEMORY_SIZE : 0)),
  memory: program.data,
  steps: 0,
  stopped: program.instructions.length ? null : 'There is nothing to run yet.',
  failed: false,
});

const WITH_NUMBER: Readonly<Record<string, string>> = { addi: 'add', andi: 'and', ori: 'or', xori: 'xor', slti: 'slt', sltiu: 'sltu', slli: 'sll', srli: 'srl', srai: 'sra' };
const value = (op: string, a: number, b: number): number => {
  // The form with a number in it does the same as the one with a register.
  switch (WITH_NUMBER[op] ?? op) {
    case 'add': return (a + b) | 0;
    case 'sub': return (a - b) | 0;
    case 'and': return a & b;
    case 'or': return a | b;
    case 'xor': return a ^ b;
    case 'sll': return a << (b & 31);
    case 'srl': return (a >>> (b & 31)) | 0;
    case 'sra': return a >> (b & 31);
    case 'slt': return a < b ? 1 : 0;
    default: return a >>> 0 < b >>> 0 ? 1 : 0; // sltu
  }
};
const holds = (op: string, a: number, b: number): boolean => {
  switch (op) {
    case 'beq': return a === b;
    case 'bne': return a !== b;
    case 'blt': return a < b;
    case 'bge': return a >= b;
    case 'bltu': return a >>> 0 < b >>> 0;
    default: return a >>> 0 >= b >>> 0; // bgeu
  }
};
const sizeOf = (op: string): number => (op.startsWith('lw') || op === 'sw' ? 4 : op.startsWith('lh') || op === 'sh' ? 2 : 1);
/** Why an address cannot be used, in a sentence; null where it can. */
const refused = (address: number, size: number): string | null =>
  address < MEMORY_FROM || address + size > MEMORY_FROM + MEMORY_SIZE
    ? `Address ${address} is outside the memory, which goes from ${MEMORY_FROM} to ${MEMORY_FROM + MEMORY_SIZE - 1}.`
    : address % size
      ? `Address ${address} cannot be used for ${size} bytes: it has to be a multiple of ${size}.`
      : null;

/** The number at an address, as `lw` reads it. */
export const wordAt = (memory: Uint8Array, address: number): number => {
  const at = address - MEMORY_FROM;
  return memory[at]! | (memory[at + 1]! << 8) | (memory[at + 2]! << 16) | (memory[at + 3]! << 24);
};

/** The machine one instruction on. It answers a new one; the one it was given stays as it was. */
export function step(program: Program, now: Machine): Machine {
  if (now.stopped !== null) return now;
  const one = program.instructions[now.pc / 4]!;
  const stop = (why: string, failed = false): Machine => ({ ...now, steps: now.steps + (failed ? 0 : 1), stopped: why, failed });
  if (one.op === 'ecall' || one.op === 'ebreak') return stop(`It stopped at ${one.op}.`);
  const a = now.registers[one.rs1]!;
  const b = now.registers[one.rs2]!;
  let pc = now.pc + 4;
  let write: number | null = null;
  let { memory } = now;
  if (R.includes(one.op)) write = value(one.op, a, b);
  else if (I.includes(one.op) || SHIFT.includes(one.op)) write = value(one.op, a, one.imm);
  else if (one.op === 'lui') write = one.imm << 12;
  else if (one.op === 'auipc') write = (now.pc + (one.imm << 12)) | 0;
  else if (BRANCH.includes(one.op)) pc = holds(one.op, a, b) ? now.pc + one.imm : pc;
  else if (one.op === 'jal') [write, pc] = [pc, now.pc + one.imm];
  else if (one.op === 'jalr') [write, pc] = [pc, (a + one.imm) & ~1];
  else if (one.op !== 'fence') {
    const address = (a + one.imm) | 0;
    const size = sizeOf(one.op);
    const why = refused(address, size);
    if (why) return stop(why, true);
    const at = address - MEMORY_FROM;
    if (STORE.includes(one.op)) {
      memory = memory.slice();
      for (let k = 0; k < size; k += 1) memory[at + k] = (b >> (8 * k)) & 255;
    } else {
      let read = 0;
      for (let k = 0; k < size; k += 1) read |= memory[at + k]! << (8 * k);
      write = one.op.endsWith('u') || size === 4 ? read : (read << (32 - size * 8)) >> (32 - size * 8);
    }
  }
  const end = program.instructions.length * 4;
  if (pc < 0 || pc > end || pc % 4) return stop(`It jumped to ${pc}, where there is no instruction.`, true);
  const registers = write === null || !one.rd ? now.registers : now.registers.map((was, at) => (at === one.rd ? write! : was));
  return { pc, registers, memory, steps: now.steps + 1, stopped: pc === end ? 'It ran past its last line, and that is the end.' : null, failed: false };
}

/** The program as a model moonglass can play, sweep and check: every register is one of its measures. */
export const modelOf = (program: Program): SimModel<Machine> => ({
  meta: { params: [], measures: REGISTERS.map((name) => ({ name })) },
  init: () => begun(program),
  step: (state) => step(program, state),
  measures: (state) => Object.fromEntries(REGISTERS.map((name, at) => [name, state.registers[at]!])),
});

/** The most steps a program is let take before it is said never to end. */
export const MOST_STEPS = 10_000;

/** Every state from its beginning to its end. One that does not end is stopped, and says so. */
export function runOf(program: Program, before: Before | null = null): Machine[] {
  const states = [begun(program, before)];
  while (states.at(-1)!.stopped === null) {
    const last = states.at(-1)!;
    if (last.steps >= MOST_STEPS) {
      states[states.length - 1] = { ...last, stopped: `It was stopped after ${MOST_STEPS.toLocaleString('en')} steps. Does its loop ever end?`, failed: true };
      break;
    }
    const next = step(program, last);
    // What fails takes no step: it is the same place, with why it can go no further.
    if (next.steps === last.steps) states[states.length - 1] = next;
    else states.push(next);
  }
  return states;
}

const MATHS: Readonly<Record<string, string>> = { add: '+', sub: '−', and: 'and', or: 'or', xor: 'xor' };

/** What the instruction about to run will do, in a sentence for somebody learning. */
export function explained(program: Program, now: Machine): string {
  if (now.stopped !== null) return now.stopped;
  const one = program.instructions[now.pc / 4]!;
  const next = step(program, now);
  if (next.failed) return next.stopped!;
  const rd = REGISTERS[one.rd]!;
  const [x, y] = [REGISTERS[one.rs1]!, REGISTERS[one.rs2]!];
  const [a, b] = [now.registers[one.rs1]!, now.registers[one.rs2]!];
  const got = next.registers[one.rd]!;
  if (one.op === 'ecall' || one.op === 'ebreak') return 'The program stops here.';
  if (one.op === 'fence') return 'This does nothing here: it matters where several processors share a memory.';
  if (BRANCH.includes(one.op)) {
    const than = { beq: ['equal to', 'not equal to'], bne: ['not equal to', 'equal to'], blt: ['less than', 'not less than'], bge: ['not less than', 'less than'], bltu: ['less than', 'not less than'], bgeu: ['not less than', 'less than'] }[one.op]!;
    const yes = holds(one.op, a, b);
    const other = one.rs2 ? `${y}, which is ${b}` : 'zero';
    return `${x} is ${a}, ${yes ? than[0] : than[1]} ${other}. ${yes ? `So it jumps to ${one.to}.` : 'So it does not jump, and goes on to the next line.'}`;
  }
  if (one.op === 'jal') return one.rd ? `It jumps to ${one.to}, and ${rd} keeps the way back.` : `It jumps to ${one.to}.`;
  if (one.op === 'jalr') return one.rd ? `It jumps to the address in ${x}, and ${rd} keeps the way back.` : `It jumps back to the address in ${x}.`;
  if (STORE.includes(one.op)) return `${b}, from ${y}, is kept in memory at ${a + one.imm}.`;
  if (!one.rd) return 'This changes nothing: the register called zero is always 0.';
  if (LOAD.includes(one.op)) return `${rd} gets what is in memory at ${a + one.imm}: ${got}.`;
  if (one.op === 'addi' && one.to) return `${rd} gets the address of ${one.to}: ${got}.`;
  if (one.op === 'addi' && !one.rs1) return `${rd} becomes ${got}.`;
  if (one.op === 'addi' && !one.imm) return `${rd} becomes the same as ${x}: ${got}.`;
  const sign = MATHS[WITH_NUMBER[one.op] ?? one.op];
  const right = R.includes(one.op) ? b : one.imm;
  if (sign) return sign === '+' && right < 0 ? `${rd} becomes ${a} − ${-right} = ${got}.` : `${rd} becomes ${a} ${sign} ${right < 0 ? `(${right})` : right} = ${got}.`;
  if (/^sl[tu]/.test(one.op) && !one.op.startsWith('sll')) return `Is ${a} less than ${right}? ${got ? 'Yes, so' : 'No, so'} ${rd} becomes ${got}.`;
  if (/^s(ll|rl|ra)/.test(one.op)) return `${rd} becomes ${a} with its bits moved ${right & 31} to the ${one.op.startsWith('sll') ? 'left' : 'right'}: ${got}.`;
  return `${rd} becomes ${got}.`;
}
