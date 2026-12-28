// From the part of C++ and CUDA that the lessons use into JavaScript, in one reading: each expression comes out as code and its type.
// What it does not know it says, with the line, and never guesses. It makes no worker and starts nothing: whoever has the text it gives does.
//
//   translated(code)   →  { code, notes }   one text of JavaScript, with all it needs in it: an expression that is a function. Called with a
//                                           function to print with, and a number for chance where a test wants its own, it runs the program
//                                           to its end and gives { exit, errors } (machine.ts, `Ended`)
//                      →  { says, line }    why it is not run, and where
//
// How it keeps to C++, and what it cannot see, is said in the notes and in docs/trials/translator.md.

import { machine, NAMES } from './machine.ts';
import { AUTO, BOOL, CHAR, DOUBLE, FLOAT, INT, LIMITS, LONG, MOMENT, NONE, UINT, ULONG, add, at, close, common, fixed, light, limitOf, loose, number, recast, reckoned, said, same, sizeOf, struct, wholeOf, type Given, type Made, type Type, type Whole } from './types.ts';
import { slipOf, vectorSlip, type Stands } from './names.ts';
import { Unread, notYet as no, wordsOf, type Token } from './words.ts';

export type Translated = { code: string; notes: string[] } | { says: string; line: number };

/** Said with every program that starts a kernel. */
export const RACES = 'The page stands in for a graphics card, and lets the threads come between each other as a card does. It shows many races, and cannot find every one: a program that comes out right here may still have one.';
/** Said with every program that starts a kernel and reads a clock. */
export const TIMES = 'The times are of the page, which stands in for a graphics card. They say nothing of a card, nor of what a compiler would make of this.';
const CLOCKS = 'This one needs a compiler. It measures how long its own work takes, and the page would show the times of JavaScript, which are not those of C or C++.';
const PLAIN_C = 'This one needs a compiler. It is a program in C, and the page runs C++ for CUDA alone.';

/** An expression: its code, and where it can be written, the address (`at`) or JavaScript's own name (`name`) it is at. `value` is what it
 *  is where that is known already, `test` its code as true or false, `drop` its code where nobody takes what it gives, and `words` what is
 *  written where it is words of the program. `over`: nothing comes after it. `reach`: how many allocations' numbers an index may have led it
 *  away, where nothing has looked at that yet (machine.ts, GAP). `braced`: what stands in a list in braces, which is no value until it is
 *  known what is wanted there (`cast`). */
interface Val { code: string; type: Type; at?: string; name?: string; value?: number; test?: string; drop?: string; words?: string; over?: boolean; of?: Sym; reach?: number; braced?: Val[] }
/** A name of the program. `from` is the word it was made at, `depth` which function in a function it is of. */
interface Sym { type: Type; at?: string; name?: string; value?: number; outside?: boolean; from?: number; depth?: number; made?: Made_ }
interface Made_ { gives: Type; takes: Given[]; kernel: boolean; host: boolean; device: boolean; written: boolean }
interface Base { type: Type; shared: boolean; kernel: boolean; device: boolean; host: boolean; still: boolean }

const RANK: Record<string, number> = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 };
const UCHAR = wholeOf(1, false);
const DIM3 = struct('dim3', [['x', UINT], ['y', UINT], ['z', UINT]]);
const PROP = struct('cudaDeviceProp', [['name', { k: 'row', of: CHAR, n: 256 }], ['totalGlobalMem', ULONG], ['maxThreadsPerBlock', INT], ['warpSize', INT], ['multiProcessorCount', INT]]);
const EVENT = at({ k: 'made', name: 'cudaEvent_t', size: NaN, align: 1, fields: new Map(), ends: false });
const some = (name: string, type: Type, ...fields: string[]): [string, Type] => [name, struct(name, fields.map((one) => [one, type]))];
const CARDS_OWN: Record<string, Type> = {
  dim3: DIM3, cudaDeviceProp: PROP, cudaEvent_t: EVENT, cudaError_t: INT, cudaMemcpyKind: INT,
  ...Object.fromEntries([some('int2', INT, 'x', 'y'), some('int3', INT, 'x', 'y', 'z'), some('uint3', UINT, 'x', 'y', 'z'), some('float2', FLOAT, 'x', 'y'), some('float3', FLOAT, 'x', 'y', 'z'), some('float4', FLOAT, 'x', 'y', 'z', 'w'), some('uchar4', UCHAR, 'x', 'y', 'z', 'w')]),
};
const NAMED: Record<string, Type> = {
  auto: AUTO, void: NONE, bool: BOOL, float: FLOAT, double: DOUBLE, size_t: ULONG, 'std::size_t': ULONG, ...CARDS_OWN,
  int8_t: wholeOf(1, true), uint8_t: UCHAR, int16_t: wholeOf(2, true), uint16_t: wholeOf(2, false), int32_t: INT, uint32_t: UINT, int64_t: LONG, uint64_t: ULONG,
};
const SIZES = ['unsigned', 'signed', 'char', 'short', 'int', 'long'];
const MARKS = ['const', 'constexpr', 'volatile', 'static', 'inline', '__forceinline__', 'struct', '__global__', '__device__', '__host__', '__shared__', 'std::vector'];
const PLACES: Record<string, [string, string, string]> = { threadIdx: ['T.x', 'T.y', 'T.z'], blockIdx: ['T.bx', 'T.by', 'T.bz'], blockDim: ['now.size[0]', 'now.size[1]', 'now.size[2]'], gridDim: ['now.grid[0]', 'now.grid[1]', 'now.grid[2]'] };
const NUMBERS: Record<string, number> = { cudaMemcpyHostToHost: 0, cudaMemcpyHostToDevice: 1, cudaMemcpyDeviceToHost: 2, cudaMemcpyDeviceToDevice: 3, cudaMemcpyDefault: 4, cudaSuccess: 0, cudaErrorInvalidValue: 1, cudaErrorMemoryAllocation: 2, cudaErrorInvalidConfiguration: 9 };
const ANY = at(NONE), LOOK = at(fixed(NONE)), LETTERS = at(fixed(CHAR)), ANYS = at(ANY);
/** Calls that are plain functions of the machine: what they take, and what they give. Only the host may make them. */
const PLAIN: Record<string, [Type[], Type]> = {
  puts: [[LETTERS], INT], putchar: [[INT], INT], malloc: [[ULONG], ANY], calloc: [[ULONG, ULONG], ANY], free: [[ANY], NONE], exit: [[INT], NONE],
  cudaMalloc: [[ANYS, ULONG], INT], cudaFree: [[ANY], INT], cudaMemcpy: [[ANY, LOOK, ULONG, INT], INT], cudaMemset: [[ANY, INT, ULONG], INT],
  cudaDeviceSynchronize: [[], INT], cudaGetLastError: [[], INT], cudaPeekAtLastError: [[], INT], cudaGetErrorString: [[INT], LETTERS],
  cudaGetDeviceCount: [[at(INT)], INT], cudaSetDevice: [[INT], INT], cudaGetDeviceProperties: [[at(PROP), INT], INT],
  cudaEventCreate: [[at(EVENT)], INT], cudaEventDestroy: [[EVENT], INT], cudaEventRecord: [[EVENT], INT], cudaEventSynchronize: [[EVENT], INT], cudaEventElapsedTime: [[at(FLOAT), EVENT, EVENT], INT],
};
/** Functions of numbers, by how many they take and what they are done by. Only those whose every digit C++ promises too. */
const MATHS: Record<string, [number, string]> = { sqrt: [1, 'sqrt'], fabs: [1, 'abs'], floor: [1, 'floor'], ceil: [1, 'ceil'], fmax: [2, 'FMAX'], fmin: [2, 'FMIN'] };
/** Which header must be asked for before a name may be used. */
const HEADERS: [RegExp, string[]][] = [
  [/^(cuda[A-Z]|make_|atomic[A-Z]|__(global|device|host|shared|syncthreads|shfl)|(threadIdx|blockIdx|blockDim|gridDim|dim3|u?int[23]|float[234]|uchar4)$)/, ['cuda_runtime.h']],
  [/^(printf|puts|putchar)$/, ['cstdio', 'stdio.h', 'iostream']],
  [/^std::vector$/, ['vector']],
  [/^std::sort$/, ['algorithm', 'functional']],
  [/^std::chrono::/, ['chrono']],
];
const NOT_KNOWN = ['switch', 'case', 'goto', 'try', 'throw', 'using', 'namespace', 'template', 'class', 'enum', 'union', 'typedef', 'new', 'delete', 'operator', 'virtual', '__constant__', '__managed__', 'static_assert', 'static_cast', 'reinterpret_cast', 'std::cout', 'std::string', 'std::array'];
/** Every name that is here for any program, for what is misspelled to be held to. */
const HERE = [
  ...Object.keys(NAMED), ...SIZES, ...MARKS, ...Object.keys(PLACES), ...Object.keys(NUMBERS), ...Object.keys(LIMITS), 'std::numeric_limits', ...Object.keys(PLAIN), ...NOT_KNOWN, ...Object.keys(MATHS).flatMap((one) => [one, `${one}f`, `std::${one}`]),
  ...['max', 'min', 'abs', 'swap', 'sort'].map((one) => `std::${one}`), 'max', 'min', 'abs', 'labs', 'llabs', 'printf', ...Object.keys(CARDS_OWN).filter((one) => /\d$/.test(one)).map((one) => `make_${one}`),
  ...['Add', 'Sub', 'Min', 'Max', 'Exch', 'CAS'].map((one) => `atomic${one}`), '__syncthreads', '__shfl_down_sync', '__shfl_up_sync',
  'if', 'else', 'for', 'while', 'do', 'return', 'break', 'continue', 'sizeof', 'true', 'false', 'nullptr', 'NULL',
];
/** Whether a type is `auto`, or an address of one. */
const guessed = (type: Type): boolean => type.k === 'auto' || (type.k === 'at' && guessed(type.of));

/** The program as JavaScript, or why not. `file` is its name, where it has one. */
export function translated(code: string, file = ''): Translated {
  try {
    const clock = wordsOf(code).words.find((one) => ['clock_gettime', 'gettimeofday', 'timespec', 'clock_t', '__rdtsc'].includes(one.text));
    if (clock) throw new Unread(CLOCKS, clock.line);
    if (/\.c$/i.test(file)) throw new Unread(PLAIN_C, 1);
    // Whatever has to have an address is found while reading, and lies in memory at the next.
    for (const kept = new Set<number>(); ; ) {
      const before = kept.size, one = read(code, kept);
      if (kept.size === before) return one;
    }
  } catch (wrong) {
    if (wrong instanceof Unread) return { says: wrong.message, line: wrong.line };
    throw wrong;
  }
}

function read(code: string, kept: Set<number>): { code: string; notes: string[] } {
  const { words, includes } = wordsOf(code);
  let i = 0;
  let next = words[0]!;
  const tops: string[] = [];
  const starts: string[] = [];
  const texts: string[] = [];
  const scopes: Map<string, Sym>[] = [new Map()];
  const structs = new Map<string, Type>();
  const kernels = words.some((one) => one.text === '__global__');
  let clocked = 0;
  // Of the function that is being read: its own places to keep things by, whether it is on the card, what it gives back and whether it
  // does, whether the block it is in holds memory, whether the loop it is in is left by a break, and the tables its blocks share.
  let [temps, names, depth] = [0, 0, 0];
  // Goes up with whatever may change something, so that what stands beside it can tell whether to be taken ahead.
  let changes = 0;
  let [card, owns, broken, returns, takesIn] = [false, false, false, false, true];
  let gives: Type = NONE;
  let apart = false;
  let shared: number[] | null = null;

  const slip = (what: string, line = next.line): never => { throw new Unread(what, line); };
  /** What the program makes outside every function, also further down than here. */
  const below = (): Set<string> => {
    let deep = 0;
    const all = new Set<string>();
    words.forEach(({ kind, text }, n) => {
      const [before, after] = [words[n - 1], words[n + 1]];
      if (kind === 'sign') deep += '({['.includes(text) ? 1 : ')}]'.includes(text) ? -1 : 0;
      else if (!deep && kind === 'name' && after && '(=;[,{'.includes(after.text) && (before?.kind === 'name' || before?.text === '*' || before?.text === '&')) all.add(text);
    });
    return all;
  };
  /** Says of a name that is not known that it is a slip, where that can be told. */
  const spelled = (what: string, stands: Stands, line: number): void => {
    const why = slipOf(what, stands, { have: [...scopes.flatMap((one) => [...one.keys()]), ...structs.keys(), ...HERE], below: below(), includes });
    if (why) slip(`“${what}” is not known here. ${why}`, line);
  };
  const unknown = (what: string, line: number, stands: Stands = 'type'): never => (NOT_KNOWN.includes(what) ? no(`“${what}”`, line) : spelled(what, stands, line), slip(`“${what}” is not known here. It is missing above, or it is a part of C++ that is not run in the page yet.`, line));
  const go = (): Token => { const one = next; next = words[++i] ?? next; return one; };
  const jump = (to: number): void => void ((i = to), (next = words[i]!));
  const is = (text: string): boolean => next.text === text && next.kind !== 'text';
  const took = (text: string): boolean => is(text) && !!go();
  const want = (text: string): void => void (took(text) || slip(`“${text}” should stand before “${next.text}”, or this is a part of C++ that is not run in the page yet.`));
  const named = (): string => (next.kind === 'name' ? go().text : slip(`A name should stand where “${next.text}” is, or this is a part of C++ that is not run in the page yet.`));
  const find = (name: string): Sym | undefined => scopes.findLast((one) => one.has(name))?.get(name);
  const temp = (): string => `t${++temps}`;
  const js = (name: string): string => `${name}_${++names}`;
  const asked = (name: string, line: number): void => {
    const [, headers] = HEADERS.find(([shape]) => shape.test(name)) ?? [];
    if (headers && !headers.some((one) => includes.has(one))) slip(`“${name}” needs a line at the top: #include <${headers[0]}>`, line);
  };

  // ---- Values and what is done with them ------------------------------------------------------------------------------------------------
  const num = (value: number, type: Type): Val => ({ code: value < 0 || Object.is(value, -0) ? `(${Object.is(value, -0) ? '-0' : value})` : String(value), type, value });
  const known = (one: Val, value: number | undefined): Val => (value === undefined ? one : num(value, one.type));
  /** The place in memory of a number, held to its allocation and to the side that asks. It is written out, as H4 and D4 have it (machine.ts),
   *  since a call for each took five times as long; in a small function handed to the machine (`apart`) they are called. */
  const held = (where: string, type: Type): string => {
    const size = sizeOf(type);
    if (apart) return `${card ? 'D' : 'H'}${size}(${where})`;
    return `(A=${where},B=A>>>0,C=(A*DOWN)|0,B>=FROM[C]&&B+${size}<=${card ? 'CARDS' : 'HOSTS'}[C]${size > 1 ? `&&!(B&${size - 1})` : ''}?B>>>${Math.log2(size)}:refused(A,${size},${card}))`;
  };
  const far = (make: () => string): string => { apart = true; const one = make(); apart = false; return one; };
  const rowOf = (type: Type): string => (type.k === 'at' ? 'F64' : type.k === 'real' ? `F${type.size * 8}` : `${(type as Whole).signed ? 'I' : 'U'}${sizeOf(type) * 8}`);
  const load = (where: string, type: Type): string => (type.k === 'whole' && type.size === 8 ? `L${type.signed ? 'L' : 'U'}(${held(where, type)})` : `${rowOf(type)}[${held(where, type)}]`);
  const store = (type: Type, where: string, what: string): string => {
    // What makes a struct is done once, and not again for each of its fields.
    if (type.k === 'made' && !/^\w+$/.test(what)) { const one = temp(); return `${one}=${what},${store(type, where, one)}`; }
    if (type.k === 'made') return [...type.fields.values()].map((one, n) => store(one.type, `${where}+${one.at}`, `${what}[${n}]`)).join();
    return type.k === 'whole' && type.size === 8 ? `SL(${held(where, type)},${what})` : `${rowOf(type)}[${held(where, type)}]=${what}`;
  };
  const place = (where: string, type: Type): Val => ({ at: where, type, code: number(type) || type.k === 'at' ? load(where, type) : where });
  /** An address that is kept or handed on is looked at, where an index led to it. */
  const near = (one: Val): string => (one.reach ? `NEAR(${one.at})` : one.at!);
  /** A row stands for the address of its first. */
  const first = (one: Val): Val => ({ code: one.at!, type: at(one.type.fixed ? fixed((one.type as { of: Type }).of) : (one.type as { of: Type }).of), reach: one.reach });
  const plain = (one: Val): Val => (one.type.k === 'row' ? { ...first(one), code: near(one), reach: 0 } : one);
  /** What is to be kept as a value of its own, so that a change of the one is no change of the other. */
  const taken = (one: Val): string => {
    const { type } = one;
    if (type.k === 'list') return one.name ? `LIKE(${one.code},${sizeOf(type.of)})` : one.code;
    if (type.k !== 'made') return one.code;
    if (one.name) return `${one.name}.slice()`;
    if (!one.at) return one.code;
    if (!light(type)) return no(`a whole ${said(type)} as a value`, words[i - 1]!.line);
    const where = temp();
    return `(${where}=${one.at},[${[...type.fields.values()].map((field) => load(`${where}+${field.at}`, field.type)).join()}])`;
  };
  const test = (one: Val): string => one.test ?? (one.type.k === 'real' ? `(${one.code}!==0)` : number(one.type) || one.type.k === 'at' ? one.code : no(`${said(one.type)} as true or false`, next.line));
  /** What stands in braces, as what is wanted there. The rest of a struct is 0, as in C++. */
  const filled = (items: Val[], to: Type, line: number): Val => {
    const room = (n: number) => { if (items.length > n) slip(`There is room for ${n} here, and more are given.`, line); };
    // C++ takes no number in braces that would come out as another. One that only the run knows it lets pass with a warning.
    const fits = (one: Val, type: Type): Val => {
      if (one.value !== undefined && number(type) && (one.type.k === 'real' ? type.k !== 'real' : recast(one.value, type) !== one.value)) slip(`${one.value} does not fit in ${said(loose(type))}, and in braces C++ takes only what does.`, line);
      return cast(one, type);
    };
    if (items.length === 1 && (to.k === 'made' || to.k === 'list') && !items[0]!.braced && same(items[0]!.type, to)) return cast(items[0]!, to);
    if (same(to, DIM3)) return sizes(items, line);
    if (to.k === 'list') {
      const v = temp(), size = sizeOf(to.of);
      changes++;
      return { code: `(${[`${v}=VEC(${items.length},${size})`, ...items.map((one, n) => store(loose(to.of), `${v}.at+${n * size}`, taken(fits(one, to.of)))), v].join()})`, type: to };
    }
    if (to.k === 'made') {
      if (!light(to)) return no(`a whole ${said(to)} made in place`, line);
      room(to.fields.size);
      return { code: `[${[...to.fields.values()].map((field, n) => (items[n] ? taken(fits(items[n]!, field.type)) : 0)).join()}]`, type: to };
    }
    if (!number(to) && to.k !== 'at') return no(`a list in braces where ${said(to)} is wanted`, line);
    room(1);
    return items[0] ? fits(items[0], to) : cast(num(0, INT), to);
  };
  const cast = (from: Val, to: Type, byHand = false): Val => {
    if (from.braced) return filled(from.braced, to, words[i - 1]!.line);
    const one = plain(from), was = one.type, line = words[i - 1]!.line;
    if (to.k === 'none') return { code: one.code, type: NONE };
    if (to.k === 'at') {
      if (one.value === 0 && !byHand) return { code: '0', type: to };
      if (was.k !== 'at') return no(`${said(was)} where ${said(to)} is wanted`, line);
      if (!byHand) {
        if (was.of.fixed && !to.of.fixed) return slip(`${said(was)} cannot stand where ${said(to)} is wanted: what it points at is const, and could be written through the other.`, line);
        if (to.of.k !== 'none' && !same(was.of, to.of)) return slip(`${said(was)} cannot stand where ${said(to)} is wanted.${was.of.k === 'none' ? ` C++ asks for it to be said: (${said(to)}).` : ''}`, line);
      }
      return { ...one, type: to };
    }
    if (same(was, to)) return { ...one, type: to };
    if (to === DIM3 && was.k === 'whole') return { code: `[${cast(one, UINT).code},1,1]`, type: to };
    if (!number(was) || !number(to)) return slip(`${said(was)} cannot stand where ${said(to)} is wanted, or this is a part of C++ that is not run in the page yet.`, line);
    const c = one.code, value = one.value === undefined ? undefined : recast(one.value, to);
    if (to.k === 'real') return known({ code: to.size === 4 ? `fround(${c})` : c, type: to }, value);
    const { size, signed, bool } = to as Whole;
    if (bool) return known({ code: `(${test(one)}?1:0)`, test: test(one), type: to }, value);
    if (size === 8) return known({ code: was.k === 'real' ? (signed ? `FL(${c})` : `UL(FL(${c}))`) : signed || !(was as Whole).signed ? c : `UL(${c})`, type: to }, value);
    const four = was.k === 'real' ? `FI(${c})` : c;
    return known({ code: size === 4 ? (signed ? `(${four}|0)` : `(${was.k === 'real' ? `FL(${c})` : c}>>>0)`) : signed ? `(${four}<<${32 - size * 8}>>${32 - size * 8})` : `(${four}&${size === 1 ? 255 : 65535})`, type: to }, value);
  };
  /** An address so many on. It is looked at here if it is to be kept, and not where it is used at once (`index`): a read or a write looks at it
   *  anyway, and sees all that one index can do, but for one of 64 bits or on what is large. */
  const moved = (p: Val, by: Val, sign: string, line: number, index = false): Val => {
    const { type } = p, size = sizeOf((type as { of: Type }).of) || no('counting on from an address of no type', line), had = p.reach ?? 0;
    const [far, how] = by.value === undefined ? [Infinity, `${by.code}*${size}`] : [Math.abs(by.value * size), num(by.value * size, INT).code];
    if (far === 0) return { code: p.code, type, reach: had };
    if (far <= (index ? 0x7fffffff : 64)) return { code: `(${p.code}${sign}${how})`, type, reach: had + (index ? 1 : 0) };
    if (sizeOf(by.type) === 8 || had + size >= 16) return { code: `STEP(${p.code},${sign === '-' ? '-' : ''}${how})`, type };
    return index ? { code: `(${p.code}${sign}${how})`, type, reach: had + size } : { code: `NEAR(${p.code}${sign}${how})`, type };
  };
  const truth = (code: string, value?: boolean): Val => known({ code: `(${code}?1:0)`, test: code, type: BOOL }, value === undefined ? undefined : Number(value));
  const worked = (left: Val, op: string, right: Val, line: number): Val => {
    const [a, b] = [plain(left), plain(right)], [x, y] = [a.value, b.value], both = x !== undefined && y !== undefined;
    if (op === '&&' || op === '||') return truth(`(${test(a)}${op}${test(b)})`, both ? (op === '&&' ? !!x && !!y : !!x || !!y) : undefined);
    if (a.type.k === 'at' && b.type.k === 'whole' && (op === '+' || op === '-')) return moved(a, b, op, line);
    if (b.type.k === 'at' && a.type.k === 'whole' && op === '+') return moved(b, a, op, line);
    if (a.type.k === 'at' && b.type.k === 'at' && op === '-' && same(loose(a.type.of), loose(b.type.of))) return { code: `APART(${a.code},${b.code},${sizeOf(a.type.of)})`, type: LONG };
    if (RANK[op]! === 6 || RANK[op]! === 7) {
      const how = op === '==' || op === '!=' ? `${op}=` : op;
      if (a.type.k === 'at' || b.type.k === 'at') {
        if (a.type.k === 'at' && b.type.k === 'at' ? same(loose(a.type.of), loose(b.type.of)) || a.type.of.k === 'none' || b.type.of.k === 'none' : RANK[op] === 6 && (x === 0 || y === 0)) return truth(`(${a.code}${how}${b.code})`);
        return slip(`${said(a.type)} cannot be held to ${said(b.type)}.`, line);
      }
      if (a.type.k === 'list' && same(a.type, b.type) && RANK[op] === 6) {
        if (!number(a.type.of)) return no(`“${op}” between two ${said(a.type)}`, line);
        return truth(`${op === '!=' ? '!' : ''}SAME(${a.code},${b.code},${sizeOf(a.type.of)},(p)=>${far(() => load('p', (a.type as { of: Type }).of))})`);
      }
    }
    if (a.type.k === 'moment' && b.type.k === 'moment' && op === '-') return { code: `(${a.code}-${b.code})`, type: { k: 'span', of: DOUBLE, per: 1 } };
    if (!number(a.type) || !number(b.type)) return no(`“${op}” between ${said(a.type)} and ${said(b.type)}`, line);
    // A shift is of the type of what is shifted, and everything else of the type the two have in common.
    const shift = op === '<<' || op === '>>', type = shift ? common(a.type, INT) : common(a.type, b.type);
    const [m, n] = [cast(a, type), shift ? cast(b, INT) : cast(b, type)];
    const value = m.value !== undefined && n.value !== undefined ? reckoned(m.value, op, n.value, type) : undefined;
    if (RANK[op]! === 6 || RANK[op]! === 7) {
      const [v, w] = [m.value!, n.value!];
      return truth(`(${m.code}${op === '==' || op === '!=' ? `${op}=` : op}${n.code})`, m.value === undefined || n.value === undefined ? undefined : op === '==' ? v === w : op === '!=' ? v !== w : op === '<' ? v < w : op === '>' ? v > w : op === '<=' ? v <= w : v >= w);
    }
    if (type.k === 'real') {
      if (!'+-*/'.includes(op)) return slip(`“${op}” is for whole numbers alone.`, line);
      return known({ code: type.size === 4 ? `fround(${m.code}${op}${n.code})` : `(${m.code}${op}${n.code})`, type }, value);
    }
    const { size, signed } = type as Whole, stays = signed ? '|0' : '>>>0';
    if (!'+-*/%'.includes(op)) {
      if (size === 8) return no(`“${op}” on numbers of 64 bits`, line);
      return known({ code: shift ? `(${m.code}${op}${!signed && op === '>>' ? '>' : ''}${n.value === undefined ? `BY(${n.code})` : `BY(${n.value})`}${stays})` : `((${m.code}${op}${n.code})${stays})`, type }, value);
    }
    if (size === 8) return known({ code: op === '/' ? `LDIV(${m.code},${n.code})` : op === '%' ? `LREM(${m.code},${n.code})` : `${signed ? 'L' : 'UL'}(${m.code}${op}${n.code})`, type }, value);
    if (op === '*') return known({ code: signed ? `imul(${m.code},${n.code})` : `(imul(${m.code},${n.code})>>>0)`, type }, value);
    const sure = n.value !== undefined && n.value !== 0 && n.value !== -1;
    if ((op === '/' || op === '%') && !sure) return known({ code: signed ? `${op === '/' ? 'DIV' : 'REM'}(${m.code},${n.code})` : `(${op === '/' ? 'LDIV' : 'LREM'}(${m.code},${n.code})>>>0)`, type }, value);
    return known({ code: `(${m.code}${op}${n.code}${stays})`, type }, value);
  };
  /** Before anything another thread can see is written, a kernel's thread may pause: so its reading and its writing can come apart. */
  const PAUSE = '(--now.left<0&&(yield 1))';
  /** Puts something new where `to` is: `make` says what, from what was there. Gives the new, or the one before (`before`). C++ works out what
   *  is written before it looks where: `first` is what is done ahead for that, and `whole` says that `make` asks nothing of what was there. */
  const change = (to: Val, make: (was: Val) => Val, line: number, { before = false, first = '', whole = false } = {}): Val => {
    const type = to.type;
    changes++;
    if (type.fixed) return slip('This is const, and is not written again.', line);
    if (type.k === 'list' && to.name) return { code: `PUT(${to.name},${cast(make(to), type).code},${sizeOf(type.of)})`, type };
    if (type.k === 'row' || type.k === 'list') return no(`writing a whole ${said(type)} at once`, line);
    if (type.k === 'made' && !light(type)) {
      const from = cast(make(to), type);
      return !card && to.at && from.at ? { code: `COPY(${to.at},${from.at},${sizeOf(type)})`, type: NONE } : no(`writing a whole ${said(type)} at once`, line);
    }
    if (to.name) {
      const drop = `${first}${to.name}=${taken(cast(make({ code: to.name, type }), type))}`, old = before ? temp() : '';
      // Whoever takes a struct from here takes one of its own.
      return before ? { code: `(${old}=${to.name},${drop},${old})`, drop, type } : { code: `(${drop})${type.k === 'made' ? '.slice()' : ''}`, drop, type };
    }
    if (!to.at) return slip('This is no place that can be written.', line);
    const [where, old, now] = [temp(), before ? temp() : '', temp()];
    const was = place(where, type);
    const made = taken(cast(make(before ? { code: old, type } : was), type));
    const finds = whole ? `${now}=${made},${where}=${to.at}` : `${first}${where}=${to.at},${before ? `${old}=${was.code},` : ''}${now}=${made}`;
    return { code: `(${finds},${card ? `${PAUSE},` : ''}${store(type, where, now)},${before ? old : now})`, type };
  };
  /** Where a variable is, as a number: one that is JavaScript's own lies in memory at the next reading. */
  const address = (one: Val, line: number, what: string): string => {
    if (one.at) return near(one);
    if (one.of?.from === undefined) return no(what, line);
    kept.add(one.of.from);
    return '0';
  };

  // ---- Expressions, from what binds least to what binds most -----------------------------------------------------------------------------
  const expression = (): Val => {
    let one = assignment();
    while (took(',')) { const then = assignment(); one = { code: `(${one.drop ?? one.code},${then.type.k === 'made' && !light(then.type) ? then.code : taken(then)})`, drop: `${one.drop ?? one.code},${then.drop ?? then.code}`, type: then.type }; }
    return one;
  };
  const assignment = (): Val => {
    const line = next.line, had = changes, left = conditional(), still = changes === had;
    if (took('=')) {
      const right = is('{') ? lent(cast(inBraces(), left.type)) : plain(assignment());
      // A field of a variable is found before what is written there is worked out, and that may put another struct in its place.
      if (!left.name?.endsWith(']') || right.value !== undefined || changes === had) return change(left, () => right, line, { whole: true });
      const by = temp();
      return change(left, () => ({ code: by, type: right.type }), line, { first: `${by}=${right.code},` });
    }
    const right_ = is('>') && words[i + 1]?.text === '>=' && words[i + 1]!.glued;
    if (!right_ && (next.kind !== 'sign' || !/^([-+*/%&|^]|<<)=$/.test(next.text))) return left;
    const op = right_ ? (go(), go(), '>>') : go().text.slice(0, -1), right = plain(assignment());
    // What is known already is the same whenever it is looked at, and so is a variable where nothing on the left changes one.
    if (right.value !== undefined || (right.name && still)) return change(left, (was) => worked(was, op, right, line), line);
    const by = temp();
    return change(left, (was) => worked(was, op, { code: by, type: right.type }, line), line, { first: `${by}=${right.code},` });
  };
  const conditional = (): Val => {
    const line = next.line, if_ = binary(1);
    if (!took('?')) return if_;
    const [yes, , other] = [plain(assignment()), want(':'), plain(assignment())];
    const type = number(yes.type) && number(other.type) ? (same(yes.type, other.type) ? loose(yes.type) : common(yes.type, other.type)) : yes.value === 0 || (other.type.k === 'at' && other.type.of.fixed) ? other.type : yes.type;
    if (type.k === 'list') return no(`“?” between two ${said(type)}`, line);
    const [a, b] = [cast(yes, type), cast(other, type)];
    return known({ code: `(${test(if_)}?${taken(a)}:${taken(b)})`, type }, if_.value === undefined || !number(type) ? undefined : if_.value ? a.value : b.value);
  };
  /** The sign that comes next, where it stands between two: `>>` is two words here, and `>>>` ends what is started on a card. */
  const between = (): string => {
    if (next.kind !== 'sign') return '';
    const [second, third] = [words[i + 1], words[i + 2]];
    if (next.text !== '>' || !second?.glued || !second.text.startsWith('>')) return next.text;
    return second.text === '>=' || (third?.text === '>' && third.glued) ? '' : '>>';
  };
  const binary = (least: number): Val => {
    let left = unary();
    for (let op = between(); (RANK[op] ?? 0) >= least; op = between()) {
      const { line } = go();
      if (op === '>>') go();
      left = worked(left, op, binary(RANK[op]! + 1), line);
    }
    return left;
  };
  const unary = (): Val => {
    const { line, kind, text } = next;
    if (kind === 'name' && text === 'sizeof') {
      go();
      const wrapped = is('(') && isType(words[i + 1]!);
      if (wrapped) go();
      const one = wrapped ? null : unary(), type = one ? one.type : pointers(typeName().type);
      if (wrapped) want(')');
      return Number.isNaN(sizeOf(type)) || one?.words !== undefined ? no(`the size of ${one?.words === undefined ? said(type) : 'words'}`, line) : num(sizeOf(type), ULONG);
    }
    if (kind !== 'sign') return postfix();
    // What stands in brackets of its own may begin with something made in place: (V{1, 2}) and (float(n) / 2).
    if (text === '(' && isType(words[i + 1]!) && !'({'.includes(words[i + 2]!.text)) {
      go();
      const type = pointers(typeName().type);
      want(')');
      return cast(unary(), type, true);
    }
    if (took('++') || took('--')) return change(unary(), (was) => worked(was, text[0]!, num(1, INT), line), line);
    if (took('!')) { const one = plain(unary()); return truth(`!${test(one)}`, one.value === undefined ? undefined : !one.value); }
    if (took('-') || took('+') || took('~')) {
      const one = unary();
      if (!number(one.type) || (text === '~' && (one.type.k === 'real' || sizeOf(one.type) === 8))) return no(`“${text}” before ${said(one.type)}`, line);
      const as = cast(one, one.type.k === 'real' ? loose(one.type) : common(one.type, INT));
      if (text === '~') return worked(as, '^', num(-1, INT), line);
      return text === '+' ? as : as.type.k === 'real' ? known({ code: `(-${as.code})`, type: as.type }, as.value === undefined ? undefined : -as.value) : worked(num(0, as.type), '-', as, line);
    }
    if (took('*')) { const one = plain(unary()); return one.type.k === 'at' && !Number.isNaN(sizeOf(one.type.of)) ? place(one.code, one.type.of) : no(`“*” before ${said(one.type)}`, line); }
    if (took('&')) { const one = unary(); return { code: address(one, line, 'the address of this'), type: at(one.type) }; }
    return postfix();
  };
  const postfix = (): Val => {
    let one = primary();
    for (;;) {
      const line = next.line;
      if (took('[')) {
        const had = changes;
        let which = expression(), ahead = '';
        want(']');
        if (which.type.k !== 'whole') return no(`a place counted by ${said(which.type)}`, line);
        const from = one.type.k === 'list' ? begins(one) : one.type.k === 'row' ? first(one) : one;
        if (from.type.k !== 'at') return no(`“[” after ${said(one.type)}`, line);
        // Where a vector's numbers lie is asked once the index is known: what works it out may have made the vector longer.
        if (one.type.k === 'list' && one.name && changes !== had) { const by = temp(); ahead = `${by}=${which.code},`; which = { code: by, type: which.type }; }
        const { code, reach } = moved(from, which, '+', line, true);
        one = { ...place(ahead ? `(${ahead}${code})` : code, from.type.of), reach };
      } else if (is('.') || is('->')) {
        const arrow = go().text === '->', name = named();
        if (arrow && one.type.k !== 'at') return slip(`“->” is for an address, and this is ${said(one.type)}: write “.”.`, line);
        const type = arrow ? (one.type as { of: Type }).of : one.type;
        if (!arrow && type.k === 'list') { one = asksList(one, type, name, line); continue; }
        if (!arrow && type.k === 'span' && name === 'count') { want('('), want(')'); one = cast({ code: `(${one.code}*${type.per})`, type: DOUBLE }, type.of); continue; }
        const field = type.k === 'made' ? type.fields.get(name) : undefined;
        // The program's own struct has what stands in it, and nothing more.
        if (!field && type.k === 'made' && structs.has(type.name)) return slip(`“.${name}” is not in ${type.name}, which has ${[...type.fields.keys()].join(', ').replace(/, ([^,]*)$/, ' and $1') || 'nothing'}.`, line);
        if (!field) return no(`“.${name}” of ${said(type)}`, line);
        const own = type.fixed ? fixed(field.type) : field.type, n = [...(type as Made).fields.keys()].indexOf(name);
        if (arrow || one.at) one = { ...place(`(${arrow ? one.code : one.at}+${field.at})`, own), reach: arrow ? 0 : one.reach };
        else one = { code: `${one.code}[${n}]`, type: own, ...(one.name ? { name: `${one.name}[${n}]`, of: one.of } : {}) };
      } else if (is('++') || is('--')) {
        const op = go().text[0]!;
        one = change(one, (was) => worked(was, op, num(1, INT), line), line, { before: true });
      } else return one;
    }
  };
  const begins = (one: Val): Val => { const { of } = one.type as { of: Type }; return { code: `${one.code}.at`, type: at(one.type.fixed ? fixed(of) : of) }; };
  /** What is asked of a std::vector by name. */
  const asksList = (one: Val, type: Extract<Type, { k: 'list' }>, name: string, line: number): Val => {
    want('(');
    changes++;
    const all = list(')', true), size = sizeOf(type.of), first = begins(one);
    const wants = (n: number) => { if (all.length !== n) slip(`“${name}” of a vector takes ${n}, and is given ${all.length}.`, line); };
    const writes = () => { if (type.fixed || !one.name) slip('This vector is const, and is not changed.', line); };
    const [p, v] = [temp(), temp()];
    // These look at the vector twice, and what makes one is to be called once.
    if (!one.name && (name === 'end' || name === 'back')) return no(`“${name}” of a vector that has no name`, line);
    switch (name) {
      case 'size': return wants(0), { code: `${one.code}.n`, type: ULONG };
      case 'empty': return wants(0), truth(`(${one.code}.n===0)`);
      case 'data': case 'begin': return wants(0), first;
      case 'end': return wants(0), { code: `(${first.code}+${one.code}.n*${size})`, type: first.type };
      case 'front': return wants(0), place(first.code, (first.type as { of: Type }).of);
      case 'back': return wants(0), place(`(${first.code}+(${one.code}.n-1)*${size})`, (first.type as { of: Type }).of);
      case 'at': return wants(1), place(`AT(${one.code},${cast(all[0]!, ULONG).code},${size})`, (first.type as { of: Type }).of);
      case 'push_back': return wants(1), writes(), { code: `(${v}=${taken(cast(all[0]!, type.of))},${p}=PUSH(${one.code},${size}),${store(type.of, p, v)})`, type: NONE };
      case 'pop_back': return wants(0), writes(), { code: `POP(${one.code},${size})`, type: NONE };
      case 'clear': return wants(0), writes(), { code: `RESIZE(${one.code},0,${size})`, type: NONE };
      case 'resize':
        writes();
        if (all.length !== 1 && all.length !== 2) wants(1);
        return { code: `RESIZE(${[one.code, cast(all[0]!, ULONG).code, size, ...filling(type.of, all[1])].join()})`, type: NONE };
      default: return slip(vectorSlip(name) ?? no(`“${name}” of a vector`, line), line);
    }
  };
  /** What a vector's new places are given: a value, and how one is written. */
  const filling = (of: Type, value: Val | undefined): string[] => (value ? [taken(cast(value, of)), `(p,v)=>{${far(() => store(of, 'p', 'v'))}}`] : []);
  /** What stands one after the other up to `end`; with `braces`, lists in braces among them. */
  const list = (end: string, braces = false): Val[] => {
    const all: Val[] = [];
    if (took(end)) return all;
    do {
      if (end === '}' && is(end)) break;
      all.push(braces && is('{') ? inBraces() : assignment());
    } while (took(','));
    want(end);
    return all;
  };
  const inBraces = (): Val => { want('{'); return { code: '', type: NONE, braced: list('}', true) }; };
  /** What stands in braces where nothing says of what type it is: that is told by what stands there. */
  const alike = (line: number): { of: Type; all: Val[] } => {
    want('{');
    const all = list('}').map(plain), of = loose(all[0]?.type ?? slip('There is nothing in these braces, so C++ cannot tell of what type it would be.', line)), other = all.find((one) => !same(one.type, of));
    if (other) return slip(`What stands in these braces has to be all of one type, and here are ${said(of)} and ${said(loose(other.type))}.`, line);
    return { of, all };
  };
  /** A vector with no name that is only looked at, given back as the block round it ends. */
  const lent = (one: Val): Val => (one.type.k === 'list' && !one.name ? ((owns = true), { ...one, code: `KEEP(O,${one.code})` }) : one);
  const written = (text: string, line: number): string => {
    const PLAINLY: Record<string, string> = { n: '\n', t: '\t', r: '\r', '0': '\0', '\\': '\\', '"': '"', "'": "'", a: '\x07', b: '\b', f: '\f', v: '\v' };
    return text.slice(1, -1).replace(/\\(.)(\d?)/gs, (all, after: string, digit: string) => (PLAINLY[after] === undefined || (after === '0' && digit) ? no(`“${all}” in words`, line) : PLAINLY[after] + digit));
  };
  const primary = (): Val => {
    const { kind, text, line } = go();
    if (kind === 'sign' && text === '(') { const one = expression(); want(')'); return one; }
    if (kind === 'sign' && text === '[') return lambda(line);
    if (kind === 'text') {
      let all = written(text, line);
      while (next.kind === 'text') all += written(go().text, line);
      if (!texts.includes(all)) texts.push(all);
      return { code: `W[${texts.indexOf(all)}]`, type: LETTERS, words: all };
    }
    if (kind === 'letter') { const one = written(text, line); return one.length === 1 && one < '\x80' ? num(one.charCodeAt(0), CHAR) : no(`the letter ${text}`, line); }
    if (kind === 'number') {
      const hex = /^0x/i.test(text);
      if (!hex && /[.eEfF]/.test(text)) return /l$/i.test(text) ? no('long double', line) : /f$/i.test(text) ? num(Math.fround(Number(text.slice(0, -1))), FLOAT) : num(Number(text), DOUBLE);
      const [, digits, end] = /^(.*?)([uUlL]*)$/.exec(text)!;
      const value = Number(/^0\d/.test(digits!) ? `0o${digits!.slice(1)}` : digits);
      if (!(value <= Number.MAX_SAFE_INTEGER)) return no(`the number ${text}`, line);
      const [unsigned, long] = [/u/i.test(end!), /l/i.test(end!) || value > 0xffffffff || (!hex && !/u/i.test(end!) && value > 0x7fffffff)];
      return num(value, wholeOf(long ? 8 : 4, !(unsigned || (!long && value > 0x7fffffff))));
    }
    if (kind !== 'name') return slip(`“${text}” is not expected here, or this is a part of C++ that is not run in the page yet.`, line);
    const symbol = find(text);
    if (symbol) return used(symbol, text, line);
    asked(text, line);
    if (Object.hasOwn(NUMBERS, text)) return num(NUMBERS[text]!, INT);
    // No header is asked for: which others bring these too is not the same with every compiler.
    if (Object.hasOwn(LIMITS, text)) return limit(text, ...LIMITS[text]!, line);
    if (text === 'std::numeric_limits' && took('<')) {
      const type = loose(pointers(typeName().type)), [, , which] = [want('>'), want('::'), named()], called = `std::numeric_limits<${said(type)}>::${which}`;
      if ((which !== 'max' && which !== 'min' && which !== 'lowest') || !number(type)) return no(`“${called}”`, line);
      want('('), want(')');
      return limit(`${called}()`, limitOf(which, type), type, line);
    }
    if (text === 'true' || text === 'false') return num(text === 'true' ? 1 : 0, BOOL);
    if (text === 'nullptr' || text === 'NULL') return { code: '0', type: ANY, value: 0 };
    if (Object.hasOwn(PLACES, text)) {
      want('.');
      const which = 'xyz'.indexOf(named());
      if (!card || which < 0) return slip(`${text}.x, .y and .z are for a kernel to ask.`, line);
      return { code: PLACES[text]![which]!, type: fixed(UINT) };
    }
    // What the stand-in there is today counts, for the checks of a lesson: the atomic adds that were really done, and the atomic maxes.
    if (text === 'here::adds') return { code: 'now.adds', type: ULONG };
    if (text === 'here::maxes') return { code: 'now.maxes', type: ULONG };
    // The threads in a block of the last kernel that was started, which the stand-in there has by the same name.
    if (text === 'here::block_size') { want('.'), want('x'); return { code: 'now.size[0]', type: UINT }; }
    // And what a check with a compiler finds out by itself: how many times a kernel was given one address twice.
    if (text === 'here::twice') return { code: 'now.twice', type: ULONG };
    if (text === 'std::chrono::duration') return duration(line);
    if (text === 'std::vector' && is('<')) {
      jump(i - 1);
      const { type } = typeName();
      return is('{') ? cast(inBraces(), type) : no('a vector made in place by anything but a list in braces', line);
    }
    if ((Object.hasOwn(NAMED, text) || structs.has(text) || SIZES.includes(text)) && (is('(') || is('{'))) {
      const type = structs.get(text) ?? NAMED[text] ?? (text === 'unsigned' ? UINT : text === 'char' ? CHAR : text === 'long' ? LONG : text === 'int' ? INT : no(`“${text}${next.text}”`, line));
      if (is('{')) return cast(inBraces(), type);
      go();
      const all = list(')');
      return type === DIM3 ? sizes(all, line) : all.length === 1 && number(type) ? cast(all[0]!, type, true) : no(`“${text}” made of ${all.length}`, line);
    }
    if (!took('(')) return unnamed(text, line);
    changes++;
    if (/^std::(min|max)$/.test(text) && is('{')) {
      const { of, all } = alike(line);
      if (took(',') || !number(of)) return no(`“${text}” of a list in braces of ${said(of)}, or by a function of its own`, line);
      want(')');
      return { code: all.map((one) => one.code).reduce((was, one) => `${text === 'std::max' ? 'MAX' : 'MIN'}(${was},${one})`), type: of };
    }
    return called(text, list(')'), line);
  };
  const limit = (text: string, value: number | undefined, type: Type, line: number): Val => (value === undefined ? no(`“${text}”, a whole number of 64 bits that is past 2^53`, line) : num(value, type));
  /** A name that is not known and is no call: a value, or a type at the head of a line. What a goto goes to is no slip. */
  const unnamed = (text: string, line: number): never => {
    const isFirst = i < 2 || [';', '{', '}'].includes(words[i - 2]!.text), after = words[i + 2]?.text ?? '';
    const isType = next.kind === 'name' || (isFirst && (is('*') || is('&')) && words[i + 1]?.kind === 'name' && ['=', ';', ','].includes(after));
    if (isFirst && is(':')) return no(`“${text}:”`, line);
    return unknown(text, line, isType ? 'type' : 'value');
  };
  const sizes = (all: Val[], line: number): Val => (all.length > 3 ? slip(`dim3 takes three at most, and is given ${all.length}.`, line) : { code: `[${[0, 1, 2].map((n) => (all[n] ? cast(all[n]!, UINT).code : 1)).join()}]`, type: DIM3 });
  const duration = (line: number): Val => {
    want('<');
    const type = pointers(typeName().type), per = took(',') ? { 'std::milli': 1, 'std::micro': 1e3, 'std::nano': 1e6 }[named()] : 1e-3;
    want('>'), want('(');
    const [one] = list(')');
    return one?.type.k === 'span' && per && number(type) ? { code: one.code, type: { k: 'span', of: type, per } } : no('this use of std::chrono::duration', line);
  };
  const used = (symbol: Sym, text: string, line: number): Val => {
    if (!symbol.made) {
      if (card && symbol.outside && symbol.value === undefined) return slip(`“${text}” is a variable of the host, and a kernel cannot reach it. Give it to the kernel as it is started.`, line);
      if (!takesIn && !symbol.outside && symbol.value === undefined && (symbol.depth ?? 0) < depth) return slip(`“${text}” is outside this function, which says with [] that it takes in nothing. Write [&], or give it.`, line);
      if (symbol.value !== undefined) return { ...num(symbol.value, symbol.type), of: symbol };
      if (symbol.type.k === 'does') { want('('), changes++; return { code: `${symbol.name}(${handedOver(list(')', true), symbol.type.takes, text, line).join()})`, type: symbol.type.gives }; }
      return symbol.at ? { ...place(symbol.at, symbol.type), of: symbol } : { code: symbol.name!, name: symbol.name!, type: symbol.type, of: symbol };
    }
    const { kernel, takes, gives: back, host, device } = symbol.made;
    changes++;
    let how = '';
    if (took('<<<')) {
      if (!kernel || card) return slip(kernel ? 'A kernel is started by the host, and not by a kernel.' : `“${text}” is no kernel: only one that is marked __global__ is started on a card.`, line);
      const [grid, , size] = [cast(conditional(), DIM3), want(','), cast(conditional(), DIM3)];
      if (is(',')) return no('starting a kernel with more than a grid and a block', line);
      want('>'), want('>'), want('>');
      how = `${taken(grid)},${taken(size)}`;
    } else if (kernel) return slip(`“${text}” is a kernel, and is started with <<<blocks, threads>>>.`, line);
    else if (card ? !device : !host) return slip(card ? `“${text}” is a function of the host, and a kernel cannot call it. Mark it __device__ for that.` : `“${text}” is marked __device__, and only a kernel can call it.`, line);
    want('(');
    const given = handedOver(list(')', true), takes, text, line);
    if (kernel) return { code: `LAUNCH(${[`${text}_d`, `${text}_s`, how, ...given].join()})`, type: NONE };
    return card ? { code: `(yield* ${text}_d(${['T', ...given].join()}))`, type: back } : { code: `${text}_h(${given.join()})`, type: back };
  };
  /** What a function is given, as it takes it: a value of its own, or where the variable is. */
  const handedOver = (all: Val[], takes: Given[], text: string, line: number): string[] => {
    if (all.length !== takes.length) slip(`“${text}” takes ${takes.length}, and is given ${all.length}.`, line);
    return all.map((given, n) => {
      const { type, ref } = takes[n]!;
      if (!ref) return taken(cast(given, type));
      if (!type.fixed && (given.braced || (type.k === 'list' && given.type.k === 'list' && !given.name))) return slip(`“${text}” wants a variable of the type ${said(type)} there, to give something back in.`, line);
      const one = given.braced ? cast(given, type) : given;
      if (one.type.fixed && !type.fixed) return slip(`“${text}” may change what it is given there, and this is const.`, line);
      if (type.k === 'list') return same(one.type, type) ? lent(one).code : slip(`“${text}” takes ${said(type)}, and is given ${said(one.type)}.`, line);
      if (same(one.type, type) && (one.at || (one.of && one.value === undefined))) return address(one, line, 'this given by another name');
      if (!type.fixed) return slip(`“${text}” wants a variable of the type ${said(type)} there, to give something back in.`, line);
      // A value with no name of its own is put down where it can be looked at.
      owns = true;
      const [where, value] = [temp(), temp()];
      return `(${value}=${taken(cast(one, type))},${where}=own(O,${sizeOf(type)},${card}),${store(loose(type), where, value)},${where})`;
    });
  };
  const called = (text: string, all: Val[], line: number): Val => {
    const wants = (n: number) => { if (all.length !== n) slip(`“${text}” takes ${n}, and is given ${all.length}.`, line); };
    const bare = text.replace(/^std::/, '');
    if (text === 'printf') {
      const how = all[0] ? plain(all[0]) : undefined;
      if (how?.type.k !== 'at' || sizeOf(how.type.of) !== 1) return slip('printf begins with the words to print.', line);
      const rest = all.slice(1).map((one) => (one.type.k === 'real' ? cast(one, DOUBLE) : plain(one)));
      const kinds = rest.map(({ type }) => (type.k === 'real' ? 'f' : type.k === 'at' && sizeOf(type.of) === 1 ? 'p' : type.k !== 'whole' ? no(`printing ${said(type)}`, line) : type.size === 8 ? 'l' : type.size === 4 && !type.signed ? 'u' : 'i')).join('');
      const does = `PRINT(${[line, how.words === undefined ? `READ(${how.code})` : JSON.stringify(how.words), `"${kinds}"`, ...rest.map((one) => one.code)].join()})`;
      return { code: card ? `(${PAUSE},${does})` : does, type: INT };
    }
    if (/^make_\w+$/.test(text) && CARDS_OWN[text.slice(5)]?.k === 'made') {
      const type = CARDS_OWN[text.slice(5)] as Made;
      wants(type.fields.size);
      return { code: `[${[...type.fields.values()].map((field, n) => cast(all[n]!, field.type).code).join()}]`, type };
    }
    if (bare === 'max' || bare === 'min') {
      wants(2);
      const [a, b] = all as [Val, Val];
      if (!number(a.type) || !same(a.type, b.type)) return slip(`“${text}” takes two of one type, and is given ${said(loose(a.type))} and ${said(loose(b.type))}.`, line);
      return { code: `${bare === 'max' ? 'MAX' : 'MIN'}(${a.code},${b.code})`, type: loose(a.type) };
    }
    // Those of std have one for each type, and so has the plain name where C's own header is asked for by its old name.
    const each = text !== bare || includes.has('math.h') || (bare === 'abs' && includes.has('stdlib.h')), of = all[0]?.type;
    if (/^(ll?)?abs$/.test(bare) && all.length === 1 && of?.k === 'whole') {
      const long = bare !== 'abs' || of.size === 8;
      if (bare === 'abs' && !of.signed && of.size >= 4) return slip(`“${text}” has none for ${said(loose(of))}, which is never below 0.`, line);
      if (long && bare === 'abs' && !each) return slip('“abs” may be the one for int alone, which would cut a long short. Write std::abs.', line);
      return long ? { code: `abs(${cast(all[0]!, LONG).code})`, type: LONG } : { code: `(abs(${cast(all[0]!, INT).code})|0)`, type: INT };
    }
    if (bare === 'abs' && of?.k === 'real' && !each) return slip('“abs” may be the one for whole numbers alone. Write fabsf for a float, and fabs for a double.', line);
    const single = bare.endsWith('f') && Object.hasOwn(MATHS, bare.slice(0, -1)), name = bare === 'abs' ? 'fabs' : single ? bare.slice(0, -1) : bare;
    const maths = Object.hasOwn(MATHS, name) ? MATHS[name] : undefined;
    if (maths) {
      wants(maths[0]);
      // sqrtf is of floats, sqrt of doubles, and std::sqrt of what it is given.
      const type = single || (each && all.every((one) => one.type.k === 'real' && one.type.size === 4)) ? FLOAT : DOUBLE;
      const code = `${maths[1]}(${all.map((one) => cast(one, type).code).join()})`;
      return { code: type === FLOAT ? `fround(${code})` : code, type };
    }
    if (text === '__syncthreads') return wants(0), card ? { code: '(yield 2)', type: NONE } : slip('Only a kernel waits at a barrier.', line);
    if (text === '__shfl_down_sync' || text === '__shfl_up_sync') {
      wants(3);
      const [mask, one, by] = all as [Val, Val, Val];
      if (!card || !number(one.type)) return slip(`“${text}” is for a kernel, and hands on a number.`, line);
      if (mask.value === undefined || mask.value >>> 0 !== 0xffffffff) return no('a shuffle among fewer than all thirty-two', line);
      const lanes = temp();
      return { code: `(${lanes}=${cast(by, INT).code},T.b.slots[T.i]=${one.code},(yield 3),HANDED(T,${text.includes('down') ? '' : '-'}${lanes}))`, type: loose(one.type) };
    }
    if (/^atomic(Add|Sub|Min|Max|Exch|CAS)$/.test(text)) return atomic(text.slice(6), all, line);
    if (text === 'std::swap') return swapped(all, line);
    if (text === 'std::sort') return sorted(all, line);
    if (/^std::chrono::(steady|high_resolution|system)_clock::now$/.test(text)) {
      wants(0);
      if (card) return slip('A kernel has no such clock.', line);
      clocked ||= line;
      return { code: 'clock()', type: MOMENT };
    }
    const [takes, back] = (Object.hasOwn(PLAIN, bare) && !/^std::cuda/.test(text) ? PLAIN[bare] : undefined) ?? unknown(text, line, 'call');
    if (card) return slip(`“${text}” is a function of the host, and a kernel cannot call it.`, line);
    wants(takes.length);
    if (text === 'cudaEventRecord') clocked ||= line;
    const given = all.map((one, n) => {
      const type = takes[n]!, was = plain(one);
      return type === ANYS ? (was.type.k === 'at' && was.type.of.k === 'at' && !was.type.of.fixed ? was.code : slip(`“${text}” wants the address of a pointer there, such as &a, and is given ${said(was.type)}.`, line)) : cast(one, type).code;
    });
    return { code: `calls.${bare}(${given.join()})`, type: back, over: bare === 'exit' };
  };
  /** Reading, working out and writing in one step that nobody can come between: no pause is in it. */
  const atomic = (how: string, all: Val[], line: number): Val => {
    const where = all[0] && plain(all[0]);
    if (all.length !== (how === 'CAS' ? 3 : 2)) slip(`“atomic${how}” takes ${how === 'CAS' ? 3 : 2}, and is given ${all.length}.`, line);
    if (!card || where?.type.k !== 'at' || !number(where.type.of) || sizeOf(where.type.of) < 4) return slip(`“atomic${how}” is for a kernel, and takes an address of a number of 4 or 8 bytes.`, line);
    const type = where.type.of;
    if (type.fixed) return slip('This is const, and is not written again.', line);
    const [to, by, other, was] = [temp(), temp(), how === 'CAS' ? temp() : '', temp()], [a, b] = [{ code: was, type }, { code: by, type }];
    const put = how === 'Add' || how === 'Sub' ? cast(worked(a, how === 'Add' ? '+' : '-', b, line), type).code : how === 'Min' ? `MIN(${was},${by})` : how === 'Max' ? `MAX(${was},${by})` : how === 'CAS' ? `(${was}===${by}?${other}:${was})` : by;
    return { code: `(${to}=${where.code},${by}=${cast(all[1]!, type).code},${other ? `${other}=${cast(all[2]!, type).code},` : ''}${PAUSE},${was}=${load(to, type)},${store(type, to, put)},${how === 'Add' ? 'now.adds++,' : how === 'Max' ? 'now.maxes++,' : ''}${was})`, type };
  };
  const swapped = (all: Val[], line: number): Val => {
    const [a, b] = all;
    if (all.length !== 2 || !a || !b || !same(a.type, b.type) || a.type.fixed || b.type.fixed || !(a.name || a.at) || !(b.name || b.at)) return slip('std::swap takes two variables of one type, and neither may be const.', line);
    if (a.type.k === 'list') return { code: `SWAP(${a.code},${b.code})`, type: NONE };
    if (card || a.type.k === 'row' || (a.type.k === 'made' && !light(a.type))) return no('this use of std::swap', line);
    const [x, y, was, now] = [temp(), temp(), temp(), temp()];
    const put = (one: Val, where: string, what: string) => (one.name ? `${one.name}=${what}` : store(one.type, where, what));
    const from = (one: Val, where: string) => taken(one.name ? one : place(where, one.type));
    return { code: `(${a.name ? '' : `${x}=${a.at},`}${b.name ? '' : `${y}=${b.at},`}${was}=${from(a, x)},${now}=${from(b, y)},${put(a, x, now)},${put(b, y, was)})`, type: NONE };
  };
  const sorted = (all: Val[], line: number): Val => {
    const [from, to, how] = all.map(plain);
    if (card || !from || !to || all.length > 3 || from.type.k !== 'at' || !same(from.type, to.type) || !number(from.type.of) || (how && how.type.k !== 'does')) return no('this use of std::sort', line);
    const of = from.type.of;
    if (of.fixed) return slip('This is const, and is not written again.', line);
    if (how?.type.k === 'does' && (how.type.takes.length !== 2 || how.type.takes.some((one) => one.ref || !same(one.type, of)))) return no(`std::sort by a function that takes anything but two of ${said(of)}`, line);
    return { code: `SORT(${[from.code, to.code, sizeOf(of), `(p)=>${far(() => load('p', of))}`, `(p,v)=>{${far(() => store(of, 'p', 'v'))}}`, ...(how ? [how.code] : [])].join()})`, type: NONE };
  };
  /** A function written where a value stands, after its `[`. */
  const lambda = (line: number): Val => {
    const all = took('&');
    if (!is(']')) return no('a function that takes in some of what is round it by name', line);
    go();
    if (card) return no('a function inside a kernel', line);
    const takes = took('(') ? parameters() : [];
    const had = { temps, gives, returns, owns, broken, takesIn };
    depth++;
    [takesIn, gives] = [all, took('->') ? pointers(typeName().type) : AUTO];
    const text = body('', takes, line);
    const type: Type = { k: 'does', takes: takes.map(({ type, ref }) => ({ type, ref })), gives: gives.k === 'auto' ? NONE : gives };
    ({ temps, gives, returns, owns, broken, takesIn } = had);
    depth--;
    return { code: text, type };
  };

  // ---- Types as they are written, and what is made with them -----------------------------------------------------------------------------
  const isType = (one: Token): boolean => one.kind === 'name' && !find(one.text) && (Object.hasOwn(NAMED, one.text) || SIZES.includes(one.text) || structs.has(one.text) || MARKS.includes(one.text));
  const typeName = (): Base => {
    const base: Base = { type: NONE, shared: false, kernel: false, device: false, host: false, still: false };
    const sizes: string[] = [];
    let [type, is_fixed]: [Type | undefined, boolean] = [undefined, false];
    const { line } = next;
    for (; next.kind === 'name'; ) {
      const { text } = next;
      if (took('const') || took('constexpr')) is_fixed = true;
      else if (took('static')) base.still = true;
      // Each read and each write is done here as it is written, which is all that volatile asks.
      else if (took('inline') || took('__forceinline__') || took('volatile')) continue;
      else if (['__global__', '__device__', '__host__', '__shared__'].includes(text)) {
        asked(go().text, line);
        base[text === '__global__' ? 'kernel' : text === '__device__' ? 'device' : text === '__host__' ? 'host' : 'shared'] = true;
      } else if (type) break;
      else if (SIZES.includes(text)) sizes.push(go().text);
      else if (sizes.length) break;
      else if (took('std::vector')) {
        asked(text, line);
        want('<');
        const of = pointers(typeName().type);
        want('>');
        if ((of.k === 'whole' && of.bool) || same(of, DIM3) || !(number(of) || of.k === 'at' || (of.k === 'made' && light(of)))) return no(`std::vector<${said(of)}>`, line);
        type = { k: 'list', of };
      } else if (took('struct')) {
        const name = named();
        type = is('{') ? made(name) : structs.get(name) ?? unknown(`struct ${name}`, line);
      } else if (structs.has(text)) type = structs.get(go().text)!;
      else if (Object.hasOwn(NAMED, text) && !find(text)) (type = NAMED[go().text]!), Object.hasOwn(CARDS_OWN, text) && asked(text, line);
      else break;
    }
    if (sizes.length) {
      const count = (word: string) => sizes.filter((one) => one === word).length;
      if (count('long') && next.text === 'double') return no('long double', line);
      type = wholeOf(count('char') ? 1 : count('short') ? 2 : count('long') ? 8 : 4, !count('unsigned'));
    }
    if (!type && next.kind === 'name') spelled(next.text, 'type', line);
    type ??= NOT_KNOWN.includes(next.text) ? unknown(next.text, line) : slip(`A type should stand where “${next.text}” is, or this is a part of C++ that is not run in the page yet.`, line);
    return { ...base, type: is_fixed ? fixed(type) : type };
  };
  const pointers = (type: Type): Type => { let one = type; while (took('*')) { one = at(one); if (took('const')) one = fixed(one); } return one; };
  /** `auto *` and its like as the type it is given: what `auto` stands for is what stands in its place there. */
  const told = (type: Type, by: Type, line: number): Type => (type.k === 'auto' ? (type.fixed ? fixed(by) : by) : type.k !== 'at' ? type : by.k === 'at' ? { ...type, of: told(type.of, by.of, line) } : slip(`“${said(type)}” is an address, and is given ${said(by)}.`, line));
  const rows = (type: Type): Type => {
    if (!took('[')) return type;
    // Each would begin as 1, 1, 1, and here a row begins as nothing in particular.
    if (same(type, DIM3)) return no('a row of dim3', next.line);
    // One whose length is not written has as many as it is given.
    if (took(']')) return { k: 'row', n: 0, of: type };
    const n = expression();
    want(']');
    if (n.type.k !== 'whole') return slip(`The length of a row is a whole number, and this is ${said(loose(n.type))}.`, next.line);
    if (n.value === undefined || !(n.value > 0)) return no('a row whose length is not known before it runs', next.line);
    return { k: 'row', n: n.value, of: rows(type), fixed: type.fixed };
  };
  const made = (name: string): Type => {
    const type: Made = { k: 'made', name, size: 0, align: 1, fields: new Map(), ends: false };
    structs.set(name, type);
    want('{');
    while (!took('}')) {
      const { line } = next;
      if (took('~')) {
        named(), want('('), want(')');
        type.ends = true;
        const had = { temps, gives, returns, owns, broken };
        gives = NONE;
        tops.push(`const end_${name}=${body('', [], line)};`);
        ({ temps, gives, returns, owns, broken } = had);
        continue;
      }
      const base = typeName().type;
      do {
        const each = pointers(base), field = named();
        if (is('(') || is('=') || is('{')) return no(is('(') ? 'a function inside a struct' : 'a field that is given something at once', line);
        const whole = rows(each);
        if (Number.isNaN(sizeOf(whole)) || sizeOf(whole) === 0 || same(whole, DIM3)) return no(`${said(whole)} inside a struct`, line);
        add(type, field, whole);
      } while (took(','));
      want(';');
    }
    return close(type);
  };
  const UNWRITTEN = -1515870811;
  /** What a variable holds that nobody has written: not zero, so that a program that leans on it is seen to. */
  const junk = (type: Type): string => (type.k === 'made' ? (type === DIM3 ? '[1,1,1]' : `[${[...type.fields.values()].map((one) => junk(one.type)).join()}]`) : type.k === 'real' ? num(recast(-2.8730410031497e-16, type)!, type).code : type.k === 'at' ? '1' : type.k === 'moment' ? 'NaN' : num(recast(UNWRITTEN, type) ?? UNWRITTEN >>> 0, type).code);
  /** What stands in braces, put where it belongs; the rest is 0. */
  const braces = (where: string, type: Type, into: string[]): void => {
    const { line } = next;
    want('{');
    if (same(type, DIM3)) return void into.push(`${store(DIM3, where, sizes(list('}'), line).code)};`);
    into.push(`ZERO(${where},${sizeOf(type)},${card});`);
    const places = type.k === 'row' ? Array.from({ length: type.n }, (_, n) => ({ at: n * sizeOf(type.of), type: type.of })) : type.k === 'made' ? [...type.fields.values()] : [{ at: 0, type }];
    for (let n = 0; !took('}'); n++) {
      if (n) { want(','); if (took('}')) break; }
      const one = places[n];
      if (!one) return slip(`There is room for ${places.length} here, and more are given.`, line);
      if (is('{')) braces(`${where}+${one.at}`, one.type, into);
      else if (one.type.k === 'row') return no('a row inside a row that has no braces of its own', line);
      else into.push(`${store(loose(one.type), `${where}+${one.at}`, taken(cast(assignment(), one.type)))};`);
    }
  };
  /** How many stand in the braces that come next. */
  const counted = (): number => {
    let [depth, n] = [0, 0];
    for (let k = i; ; k++) {
      const { text, kind } = words[k]!;
      if (kind === 'end') return slip('A “}” is missing.');
      if (kind !== 'sign') continue;
      if ('({['.includes(text)) depth++;
      else if (')}]'.includes(text) && !--depth) return words[k - 1]!.text === '{' ? 0 : n + (words[k - 1]!.text === ',' ? 0 : 1);
      else if (text === ',' && depth === 1) n++;
    }
  };
  /** Makes a variable of JavaScript's own, and gives its name. */
  const variable = (name: string, first: string, into: string[]): string => {
    const own = js(name);
    if (scopes.length > 1) into.push(`let ${own}=${first};`);
    else tops.push(`let ${own}=0;`), into.push(`${own}=${first};`);
    return own;
  };
  /** The variables of one line, after their type. */
  const variables = (base: Base, into: string[]): void => {
    const outside = scopes.length === 1;
    if (base.still && !outside) return no('a static variable in a function', next.line);
    if (base.kernel || base.device || base.host) return no('a variable that lives on the card', next.line);
    do {
      const from = i, each = pointers(base.type), ref = took('&'), { line } = next, name = named();
      let type = rows(each);
      if (type.k === 'none') return slip(`“${name}” cannot be void.`, line);
      if (scopes.at(-1)!.has(name)) return slip(`“${name}” is there already.`, line);
      const keep = (symbol: Omit<Sym, 'type'>) => void scopes.at(-1)!.set(name, { type, outside, from, depth, ...symbol });
      if (guessed(type) || ref) {
        if (!took('=')) return slip(`“${name}” has to be given something here.`, line);
        const one = ref || type.k === 'auto' ? assignment() : plain(assignment());
        if (type.k !== 'auto' && guessed(type)) type = told(type, plain(one).type, line);
        else if (type.k === 'auto') type = type.fixed ? fixed(ref ? one.type : plain(one).type) : ref ? one.type : loose(plain(one).type);
        else if (!same(one.type, type)) return no(`${said(one.type)} by another name, as ${said(type)}`, line);
        if (type.k === 'none' || type.k === 'auto') return slip(`“${name}” is given nothing.`, line);
        if (ref) {
          if (outside) return no('another name for a variable, outside every function', line);
          if (one.type.fixed && !type.fixed) return slip(`“${name}” could change what it is another name for, and that is const.`, line);
          keep(type.k === 'list' ? { name: one.code } : { at: variable(name, address(one, line, 'another name for this'), into) });
        } else if (type.k === 'list') (owns = true), keep({ name: variable(name, `KEEP(O,${taken(one)})`, into) });
        else if (kept.has(from) || (type.k === 'made' && !light(type))) keep({ at: room(name, type, into) }), into.push(`${store(loose(type), find(name)!.at!, taken(one))};`);
        else keep({ name: variable(name, taken(one), into) });
        continue;
      }
      if (type.k === 'list') {
        const size = sizeOf(type.of);
        let first = '';
        owns = true;
        if (took('=') && !is('{')) first = taken(cast(assignment(), type));
        if (is('{')) {
          const own = variable(name, `KEEP(O,VEC(${counted()},${size}))`, into);
          keep({ name: own });
          braces(`${own}.at`, { k: 'row', of: loose(type.of), n: counted() }, into);
          continue;
        }
        if (!first) {
          const all = took('(') ? list(')') : [];
          if (all.length === 1 && all[0]!.type.k === 'list') first = taken(cast(all[0]!, type));
          else if (all.length > 2 || (all[0] && !number(all[0].type))) return no('a vector made of this', line);
          else first = `VEC(${[all[0] ? cast(all[0], ULONG).code : 0, size, ...filling(type.of, all[1])].join()})`;
        }
        keep({ name: variable(name, `KEEP(O,${first})`, into) });
        continue;
      }
      if (base.shared) {
        if (!card) return slip('Only a kernel has shared memory.', line);
        if (!shared) return no('shared memory in a function that is no kernel', line);
        shared.push(sizeOf(type));
        if (shared.reduce((sum, one) => sum + one, 0) > 48 * 1024) return slip('A block has 48 KB of shared memory, and this is more.', line);
        keep({ at: `T.s[${shared.length - 1}]`, outside: false });
        continue;
      }
      if (type.k === 'row' || kept.has(from) || (type.k === 'made' && (!light(type) || outside))) {
        if (type.k === 'row' && !type.n) type = is('=') && words[i + 1]?.text === '{' ? { ...type, n: (go(), counted()) || slip('A row of none.', line) } : slip(`How long is “${name}”? Its length stands in the brackets.`, line);
        keep({ at: room(name, type, into) });
        const where = find(name)!.at!;
        if (took('=') && !is('{')) {
          if (type.k === 'row') return no('a row given anything but a list in braces', line);
          into.push(`${type.k === 'made' && !light(type) ? change(place(where, loose(type)), assignment, line).code : store(loose(type), where, taken(cast(assignment(), type)))};`);
        } else if (is('{')) braces(where, loose(type), into);
        else if (is('(')) {
          if (type !== DIM3 && !same(type, DIM3)) { if (!number(type) && type.k !== 'at') return no(`“${name}” made with “(”`, line); go(); into.push(`${store(loose(type), where, cast(list(')')[0] ?? no('nothing in “()”', line), type).code)};`); }
          else go(), into.push(`${store(DIM3, where, sizes(list(')'), line).code)};`);
        } else if (same(type, DIM3)) into.push(`${store(DIM3, where, '[1,1,1]')};`);
        else if (type.fixed) return slip(`“${name}” is const, and is given nothing.`, line);
        else if (outside && !(type.k === 'made' && type.ends)) into.push(`ZERO(${where},${sizeOf(type)},false);`);
        if (type.k === 'made' && type.ends) { if (!outside) return no('a struct that does something as it ends, in a function', line); into.push(`ends.push(end_${type.name});`); }
        continue;
      }
      let first: Val | null = null;
      if (is('{') || (is('=') && words[i + 1]?.text === '{')) {
        took('=');
        first = cast(inBraces(), type);
      } else if (took('=')) first = assignment();
      else if (took('(')) {
        const all = list(')');
        first = same(type, DIM3) && !(all.length === 1 && same(all[0]!.type, DIM3)) ? sizes(all, line) : all.length === 1 ? all[0]! : no(`“${name}” made of ${all.length}`, line);
      }
      if (type.fixed && !first) return slip(`“${name}” is const, and is given nothing.`, line);
      first &&= cast(first, type);
      if (type.fixed && first?.value !== undefined && number(type)) { keep({ value: first.value }); continue; }
      keep({ name: variable(name, first ? taken(first) : outside ? '0' : junk(type), into) });
    } while (took(','));
    want(';');
  };
  /** Room in memory for a variable that needs an address, for as long as its block goes on. */
  const room = (name: string, type: Type, into: string[]): string => {
    owns = true;
    return variable(name, `own(O,${sizeOf(type)},${card})`, into);
  };

  // ---- Instructions. Each says whether the program can go on past it. ---------------------------------------------------------------------
  /** A block with names of its own. What it holds in memory is given back however it is left. */
  const block = (into: string[], inside: (into: string[]) => boolean): boolean => {
    const [had, own]: [boolean, string[]] = [owns, []];
    owns = false;
    scopes.push(new Map());
    const goes = inside(own);
    scopes.pop();
    if (owns) into.push('{const m=O.length;try{', ...own, '}finally{back(O,m);}}');
    else into.push('{', ...own, '}');
    owns = had;
    return goes;
  };
  const instructions = (into: string[]): boolean => {
    let goes = true;
    while (!took('}')) {
      if (next.kind === 'end') return slip('A “}” is missing.');
      if (!instruction(into)) goes = false;
    }
    return goes;
  };
  const inner = (into: string[]): boolean => (took('{') ? block(into, instructions) : block(into, instruction));
  /** The inside of a loop: whether a break leaves it. */
  const looped = (into: string[]): boolean => {
    const had = broken;
    broken = false;
    inner(into);
    const was = broken;
    broken = had;
    return was;
  };
  const wrapped = (): Val => { want('('); const one = expression(); want(')'); return one; };
  const instruction = (into: string[]): boolean => {
    const { line } = next;
    if (took(';')) return true;
    if (took('{')) return block(into, instructions);
    if (took('if')) {
      into.push(`if(${test(wrapped())})`);
      let goes = inner(into);
      if (took('else')) into.push('else '), (goes = inner(into) || goes);
      else goes = true;
      return goes;
    }
    if (took('while')) {
      const if_ = wrapped();
      into.push(`while(${test(if_)})`);
      return looped(into) || !if_.value;
    }
    if (took('do')) {
      into.push('do');
      const left = looped(into);
      want('while');
      const if_ = wrapped();
      want(';');
      into.push(`while(${test(if_)});`);
      return left || !if_.value;
    }
    if (took('for')) return block(into, (own) => loop(own, line));
    if (took('return')) {
      if (gives.k !== 'auto' && is(';') !== (gives.k === 'none')) return slip(gives.k === 'none' ? 'This function gives nothing back.' : `This function gives back ${said(gives)}.`, line);
      if (is(';')) gives = NONE, into.push('return;');
      else {
        const one = !is('{') ? plain(expression()) : gives.k === 'auto' ? slip('C++ cannot tell from braces alone what is given back. Say it after the brackets: -> int.', line) : cast(inBraces(), gives);
        if (gives.k === 'auto') gives = loose(one.type);
        into.push(`return ${taken(cast(one, gives))};`);
      }
      returns = true;
      want(';');
      return false;
    }
    if (is('break') || is('continue')) {
      if (is('break')) broken = true;
      into.push(`${go().text};`);
      want(';');
      return false;
    }
    if (isType(next) && words[i + 1]?.text !== '(') return variables(typeName(), into), true;
    if (next.kind === 'name' && NOT_KNOWN.includes(next.text)) return no(`“${next.text}”`, line);
    const one = expression();
    into.push(`${one.drop ?? one.code};`);
    want(';');
    return !one.over;
  };
  const loop = (into: string[], line: number): boolean => {
    want('(');
    const stops = words.findIndex((one, n) => n >= i && one.kind === 'sign' && [';', ')', '=', '('].includes(one.text));
    if (isType(next) && words.slice(i, stops).some((one) => one.text === ':')) {
      const from = i, each = pointers(typeName().type), ref = took('&'), name = named();
      want(':');
      let all: Val;
      if (is('{')) {
        // A list in braces is a row of its own that nobody writes to, and all of it is there before the first round.
        const { of, all: each } = alike(line), size = sizeOf(of);
        if (!number(of) && of.k !== 'at' && !(of.k === 'made' && light(of))) return no(`“for” over a list in braces of ${said(of)}`, line);
        const where = room('list', { k: 'row', of, n: each.length }, into);
        into.push(...each.map((one, n) => `${store(of, `${where}+${n * size}`, taken(one))};`));
        all = { at: where, code: where, type: { k: 'row', of: fixed(of), n: each.length } };
      } else all = expression();
      want(')');
      // One that a function gives is made once, and kept for as long as the loop goes on.
      if (all.type.k === 'list' && !all.name) (owns = true), (all = { ...all, code: variable('all', `KEEP(O,${all.code})`, into) });
      if (all.type.k !== 'list' && all.type.k !== 'row') return no(`“for” over ${said(all.type)}`, line);
      const start = all.type.k === 'list' ? begins(all) : plain(all), of = (start.type as { of: Type }).of, size = sizeOf(of);
      const type = each.k === 'auto' ? (each.fixed ? fixed(of) : ref ? of : loose(of)) : guessed(each) ? told(each, of, line) : each;
      if (ref && (!same(type, of) || (of.fixed && !type.fixed))) return slip(`“${name}” cannot be another name for ${said(of)}.`, line);
      const p = js('p');
      into.push(`for(let ${p}=${start.code},e=${p}+${all.type.k === 'list' ? `${all.code}.n` : all.type.n}*${size};${p}<e;${p}+=${size})`);
      looped_with(into, (own) => {
        const one = place(p, of), keep = (symbol: Omit<Sym, 'type'>) => void scopes.at(-1)!.set(name, { type, from, depth, ...symbol });
        if (ref) keep({ at: p });
        else if (kept.has(from)) keep({ at: room(name, type, own) }), own.push(`${store(loose(type), find(name)!.at!, taken(cast(one, type)))};`);
        else keep({ name: variable(name, taken(cast(one, type)), own) });
      });
      return true;
    }
    if (isType(next)) variables(typeName(), into);
    else if (!took(';')) { const first = expression(); into.push(`${first.drop ?? first.code};`); want(';'); }
    const if_ = is(';') ? null : expression();
    want(';');
    const step = is(')') ? null : expression();
    want(')');
    into.push(`for(;${if_ ? test(if_) : ''};${step ? step.drop ?? step.code : ''})`);
    return looped(into) || !!(if_ && !if_.value);
  };
  /** The inside of a loop that makes a variable anew each round. */
  const looped_with = (into: string[], first: (own: string[]) => void): void => {
    const had = broken;
    block(into, (own) => (first(own), took('{') ? instructions(own) : instruction(own)));
    broken = had;
  };

  // ---- Functions --------------------------------------------------------------------------------------------------------------------------
  interface Parameter extends Given { name: string; from: number; line: number }
  /** What a function takes, after its `(`. */
  const parameters = (): Parameter[] => {
    const all: Parameter[] = [];
    if (is('void') && words[i + 1]?.text === ')') go();
    while (!took(')')) {
      if (all.length) want(',');
      const from = i, { line } = next, base = pointers(typeName().type), ref = took('&'), name = next.kind === 'name' ? go().text : '';
      let type = base;
      if (took('[')) {
        if (!is(']')) expression();
        want(']');
        type = at(base);
      }
      if (is('[') || is('=') || guessed(type) || type.k === 'none') return no(is('=') ? 'a function that has something to go on where it is given nothing' : `a function that takes ${said(type)}`, line);
      all.push({ type, ref, name, from, line });
    }
    return all;
  };
  /** What a function keeps things by on the way: A, B and C for the place in memory it is at (`held`), and as many more as it asked for. */
  const keepers = (many: number): string => `let A=0,B=0,C=0${Array.from({ length: many }, (_, n) => `,t${n + 1}`).join('')};`;
  /** The inside of a function, as JavaScript, once `gives` and `card` say what it is. */
  const body = (name: string, takes: Parameter[], line: number, main = false): string => {
    [temps, returns, owns, broken] = [0, false, false, false];
    const into: string[] = [], given: string[] = [];
    const goes = block(into, (own) => {
      for (const { type, ref, name: one, from } of takes) {
        const arg = js(one || 'none');
        given.push(arg);
        const keep = (symbol: Omit<Sym, 'type'>) => void (one && scopes.at(-1)!.set(one, { type, from, depth, ...symbol }));
        if (type.k === 'list') { keep({ name: arg }); if (!ref) (owns = true), own.push(`KEEP(O,${arg});`); }
        else if (ref) keep({ at: arg });
        else if (kept.has(from)) keep({ at: room(one, type, own) }), own.push(`${store(loose(type), find(one)!.at!, arg)};`);
        // Every thread is started with the same, and may change its own.
        else keep({ name: arg }), type.k === 'made' && own.push(`${arg}=${arg}.slice();`);
      }
      want('{');
      return instructions(own);
    });
    if (gives.k === 'auto') gives = NONE;
    let last = '';
    if (main) last = 'return 0;';
    else if (goes && gives.k !== 'none') {
      const says = `${name ? `“${name}”` : 'This function'} must give back ${said(gives)}, and comes to its end without a return.`;
      if (!returns) return slip(says, line);
      last = `stop(1,${JSON.stringify(`line ${line}: ${says}`)});`;
    }
    const own = keepers(temps);
    return `function${card ? '*' : ''} ${name && `${name}_${card ? 'd' : 'h'}`}(${[...(card ? ['T'] : []), ...given].join()}){${card ? 'const O=T.o;' : ''}${own}\n${into.join('\n')}\n${last}}`;
  };
  const functionOf = (base: Base, type: Type, line: number): void => {
    const name = named();
    want('(');
    const takes = parameters(), { kernel, device } = base, host = !kernel && (base.host || !device);
    if (kernel && type.k !== 'none') slip(`“${name}” is a kernel, and gives nothing back: it must be void.`, line);
    if (kernel && takes.some((one) => one.ref || one.type.k === 'list')) slip(`“${name}” is a kernel. It takes numbers and addresses of the card, and neither a vector nor another name for a variable.`, line);
    if (guessed(type) || type.k === 'row') no(`a function that gives back ${said(type)}`, line);
    const main = name === 'main';
    if (main && (takes.length || !same(type, INT))) no('a main that is given something, or gives back anything but int', line);
    const written = !took(';'), had = scopes[0]!.get(name);
    const shape = (all: Given[], back: Type) => `${said(back)}(${all.map((one) => `${said(one.type)}${one.ref ? '&' : ''}`).join()})`;
    if (had && (!had.made || had.made.kernel !== kernel || (had.made.written && written))) slip(`“${name}” is there already.`, line);
    if (had?.made && shape(had.made.takes, had.made.gives) !== shape(takes, type)) no(`two functions called “${name}”`, line);
    scopes[0]!.set(name, { type, made: { gives: type, takes, kernel, host, device: device || kernel, written: written || !!had?.made?.written } });
    if (!written) return;
    const start = i;
    // One that both sides may call is read twice, once for each.
    for (const side of [host ? 'host' : '', kernel || device ? 'card' : ''].filter(Boolean)) {
      jump(start);
      [card, gives, shared] = [side === 'card', loose(type), kernel ? [] : null];
      const text = body(name, takes, line, main);
      tops.push(text, ...(kernel ? [`const ${name}_s=${JSON.stringify(shared)};`] : []));
      [card, shared] = [false, null];
    }
  };

  let most = 0;
  while (next.kind !== 'end') {
    if (took(';')) continue;
    if (!isType(next)) unknown(next.text, next.line);
    const { line } = next, base = typeName();
    if (took(';')) continue;
    const start = i, type = pointers(base.type);
    if (next.kind === 'name' && words[i + 1]?.text === '(' && (base.type.k !== 'made' || isType(words[i + 2]!) || words[i + 2]!.text === ')') && !(base.type.k === 'list' && !isType(words[i + 2]!) && words[i + 2]!.text !== ')')) functionOf(base, type, line);
    else {
      jump(start);
      temps = 0;
      variables(base, starts);
      most = Math.max(most, temps);
    }
  }
  for (const [name, { made: one }] of scopes[0]!) if (one && !one.written) no(`“${name}”, which is said here and never written`, next.line);
  if (!scopes[0]!.get('main')?.made) slip('There is no main.');
  if (clocked && !kernels) slip(CLOCKS, clocked);
  const text = [
    `(print,chance)=>{"use strict";`,
    `const M=(${machine})(print,chance??Math.random()*4294967296);`,
    `const {${NAMES.join()}}=M.given,O=[],W=${JSON.stringify(texts)}.map(WORDS);`,
    ...tops,
    `return M.run(()=>{${keepers(most)}\n${starts.join('\n')}\n},main_h);}`,
  ].join('\n');
  return { code: text, notes: kernels ? [RACES, ...(clocked ? [TIMES] : [])] : [] };
}
