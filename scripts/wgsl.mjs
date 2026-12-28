// A reader of the WGSL the lessons for a graphics card are written in, for the checks here, where there is no card: it reads a program as
// WGSL is read, says by line what a card would refuse, and runs it on the processor. It knows the part of the language the lessons use: f32,
// i32, u32 and bool, vectors of them, lists, atomics, functions, if, for and while, the barrier, and the built-ins in CALLS. What it does not
// know it refuses too, and says that it is only more than it takes (`Beyond`), so that a lesson is never said to run here when it might not
// on a card. It is for the check alone: the page runs WGSL on the card, and this is not packed with the app.
//
// The lines that begin with //! are read by planOf and printed by shown (src/compute.ts), as the page does it. But for `time`: how long
// this takes says nothing of a card, so that line prints nothing.
//
// Its numbers are a card's: f32 rounded at every step, and u32 and i32 going round at 32 bits. What WGSL leaves to the card, such as the last
// digits of exp, is taken here as the nearest there is.
//
// A program is run twice. First its groups and their threads go first to last, and then last to first; in both, each thread of a group goes on
// up to a barrier before the next begins, and none goes past it until all have come. The two runs also differ in what a place past the end
// of a list is: in the first, reading it gives 0 and writing it does nothing, and in the second it is the last place there is. A card may do
// either. So an answer that comes out differently leans on what no card promises (`eitherWay`).
// What the two do not show is two threads that come between each other's reading and writing: here a plain `count += 1` loses nothing.
//
// The threads that take turns are done as runners/c/machine.ts does CUDA's: each is a function that pauses at the barrier. Its own machine is
// not used, for it is one with C's memory and addresses, and which thread goes on there is chance, where this has to be the same each time.

import { fileURLToPath } from 'node:url';
import { parentPort, Worker, workerData } from 'node:worker_threads';
import { planOf, Said, shown } from '../src/compute.ts';

/** What a card would refuse too. */
export class Refused extends Error {
  constructor(line, words) {
    const says = words.replace(/\ba (?=array|atomic|[if]32)/g, 'an ');
    super(line ? `line ${line}: error: ${says}` : `error: ${says}`);
    this.line = line;
  }
}
/** What a card may well take, and this reader does not. */
export class Beyond extends Refused {}

const words = (text) => new Set(text.split(' '));
const KEPT = words(
  'alias break case const const_assert continue continuing default diagnostic discard else enable false fn for if let loop override requires return struct switch true var while ' +
    'NULL Self abstract active alignas alignof as asm asm_fragment async attribute auto await become cast catch class co_await co_return co_yield coherent column_major common compile ' +
    'compile_fragment concept const_cast consteval constexpr constinit crate debugger decltype delete demote demote_to_helper do dynamic_cast enum explicit export extends extern external ' +
    'fallthrough filter final finally friend from fxgroup get goto groupshared highp impl implements import inline instanceof interface layout lowp macro macro_rules match mediump meta mod ' +
    'module move mut mutable namespace new nil noexcept noinline nointerpolation non_coherent noncoherent noperspective null nullptr of operator package packoffset partition pass patch ' +
    'pixelfragment precise precision premerge priv protected pub public readonly ref regardless register reinterpret_cast require resource restrict self set shared sizeof smooth snorm static ' +
    'static_assert static_cast std subroutine super target template this thread_local throw trait try type typedef typeid typename typeof union unless unorm unsafe unsized use using varying ' +
    'virtual volatile wgsl where with writeonly yield',
);
/** What WGSL has and this reader does not take: said as such, where any other name nobody made is a mistake. */
const OTHERS = words(
  'acos acosh asin asinh atan atanh atan2 cos cosh cross degrees determinant distance exp2 faceForward firstLeadingBit firstTrailingBit frexp inverseSqrt ldexp length log log2 mix modf normalize ' +
    'pow quantizeToF16 radians reflect refract reverseBits saturate sign sin sinh smoothstep step tan tanh transpose trunc all any bitcast countLeadingZeros countOneBits countTrailingZeros ' +
    'extractBits insertBits atomicCompareExchangeWeak workgroupUniformLoad storageBarrier textureBarrier vec2 vec3 vec4 vec2h vec3h vec4h f16 mat2x2 mat3x3 mat4x4 mat2x2f mat3x3f mat4x4f ' +
    'dot4U8Packed dot4I8Packed pack4x8snorm pack4x8unorm unpack4x8snorm unpack4x8unorm',
);
const SIGNS = /<<=|>>=|->|\+\+|--|[-+*/%&|^=!<>]=|&&|\|\||<<|>>|[-+*/%&|^~!<>=:,;(){}[\].@]/y;
const SPACE = /[ \t\r]+/y;
const WORD = /[\p{L}_][\p{L}\p{N}_]*/uy;
const NUMBER = /0[xX][\da-fA-F]+[iu]?|(?:\d+\.\d*|\.\d+)(?:[eE][-+]?\d+)?[fh]?|\d+[eE][-+]?\d+[fh]?|\d+[fh]|(?:0|[1-9]\d*)[iu]?/y;

function tokensOf(code) {
  const list = [];
  let [at, line] = [0, 1];
  const taken = (shape) => ((shape.lastIndex = at), shape.exec(code)?.[0]);
  const put = (kind, text, more) => (list.push({ kind, text, line, ...more }), (at += text.length));
  while (at < code.length) {
    if (code[at] === '\n') [at, line] = [at + 1, line + 1];
    else if (taken(SPACE)) at = SPACE.lastIndex;
    else if (code.startsWith('//', at)) at = code.indexOf('\n', at) < 0 ? code.length : code.indexOf('\n', at);
    else if (code.startsWith('/*', at)) {
      // One such remark may stand in another.
      const [from, began] = [at, line];
      let depth = 0;
      do {
        if (at >= code.length) throw new Refused(began, 'a remark that is never closed');
        const two = code.slice(at, at + 2);
        depth += two === '/*' ? 1 : two === '*/' ? -1 : 0;
        at += two === '/*' || two === '*/' ? 2 : 1;
      } while (depth);
      line += code.slice(from, at).split('\n').length - 1;
    } else if (/\d|\.\d/.test(code.slice(at, at + 2)) && /^[\d.]/.test(code[at])) {
      const text = taken(NUMBER);
      if (/[\w]/.test(code[at + text.length] ?? '')) throw new Refused(line, `${text}${code[at + text.length]} is no number`);
      if (text.endsWith('h')) throw new Beyond(line, 'f16 is more than this reader takes');
      const hex = /^0x/i.test(text);
      const ends = /[iu]$/.test(text) || (!hex && /f$/.test(text)) ? text.at(-1) : '';
      const type = ends ? `${ends}32` : !hex && /[.eE]/.test(text) ? 'afloat' : 'aint';
      put('number', text, { type, value: Number(ends ? text.slice(0, -1) : text) });
    } else {
      const word = taken(WORD);
      const sign = word ? null : taken(SIGNS);
      if (!word && !sign) throw new Refused(line, `${code[at]} cannot stand here`);
      put(word ? 'word' : 'sign', word ?? sign);
    }
  }
  list.push({ kind: 'end', text: '', line });
  return list;
}

/** The program as a tree: its constants, its variables outside every function, and its functions. */
function treeOf(code) {
  const list = tokensOf(code);
  let at = 0;
  const peek = (ahead = 0) => list[Math.min(at + ahead, list.length - 1)];
  const next = () => list[at++] ?? list.at(-1);
  const is = (text, ahead = 0) => peek(ahead).text === text && peek(ahead).kind !== 'number' && peek(ahead).kind !== 'end';
  const maybe = (text) => is(text) && next();
  const take = (text) => {
    if (!is(text)) throw new Refused(peek().line, `${text} is missing before ${peek().text || 'the end'}`);
    return next();
  };
  /** A `>` that closes a type, also where two stand together. */
  const closes = () => {
    if (is('>>')) list[at] = { ...peek(), text: '>' };
    else take('>');
  };
  const name = () => {
    const one = next();
    if (one.kind !== 'word') throw new Refused(one.line, `a name was wanted, and ${one.text || 'the end'} came`);
    if (KEPT.has(one.text) || one.text === '_' || one.text.startsWith('__')) throw new Refused(one.line, `${one.text} is a word WGSL keeps for itself`);
    return one.text;
  };

  const type = () => {
    const { kind, text, line } = next();
    if (kind !== 'word') throw new Refused(line, `a type was wanted, and ${text || 'the end'} came`);
    const args = [];
    if (/^(?:array|atomic|vec[234]|ptr|mat\dx\d)$/.test(text) && is('<')) {
      next();
      args.push(type());
      while (maybe(',')) if (!is('>') && !is('>>')) args.push(additive());
      closes();
    }
    return { name: text, args, line };
  };
  const args = () => {
    take('(');
    const all = [];
    while (!is(')')) {
      all.push(expression());
      if (!is(')')) take(',');
    }
    take(')');
    return all;
  };
  const primary = () => {
    const one = peek();
    if (one.kind === 'number') return next(), { k: 'number', type: one.type, value: one.value, line: one.line };
    if (maybe('(')) {
      const inner = expression();
      take(')');
      return { ...inner, bracketed: true };
    }
    if (is('true') || is('false')) return next(), { k: 'number', type: 'bool', value: one.text === 'true', line: one.line };
    if (one.kind !== 'word' || KEPT.has(one.text)) throw new Refused(one.line, `${one.text || 'the end'} cannot stand here`);
    if ((is('<', 1) && /^(?:array|atomic|vec[234])$/.test(one.text)) || (is('(', 1) && /^(?:array|bool|[iuf]32|vec[234][iuf]?)$/.test(one.text))) {
      const made = type();
      return { k: 'make', name: one.text, type: made, args: args(), line: one.line };
    }
    next();
    return is('(') ? { k: 'call', name: one.text, args: args(), line: one.line } : { k: 'name', name: one.text, line: one.line };
  };
  const postfix = () => {
    let left = primary();
    for (;;) {
      const { line } = peek();
      if (maybe('[')) {
        left = { k: 'index', of: left, at: expression(), line };
        take(']');
      } else if (maybe('.')) {
        const { kind, text } = next();
        if (kind !== 'word') throw new Refused(line, `after the point stands the name of a part, and ${text || 'the end'} came`);
        left = { k: 'member', of: left, name: text, line };
      } else return left;
    }
  };
  const unary = () => {
    const { text, line } = peek();
    if (peek().kind !== 'sign' || !['-', '!', '~', '&', '*'].includes(text)) return postfix();
    next();
    if (text === '*') throw new Beyond(line, 'a pointer is more than this reader takes');
    return { k: text === '&' ? 'address' : 'unary', op: text, of: unary(), line };
  };
  const isAny = (ops) => peek().kind === 'sign' && ops.includes(peek().text);
  const row = (below, ops) => () => {
    let left = below();
    while (isAny(ops)) {
      const { text, line } = next();
      left = { k: 'binary', op: text, left, right: below(), line };
    }
    return left;
  };
  const additive = row(row(unary, ['*', '/', '%']), ['+', '-']);
  const isPlain = (one) => one.bracketed || !['binary', 'choice'].includes(one.k);
  const needsBrackets = (line, op) => {
    throw new Refused(line, `${op} beside another sign needs brackets in WGSL, to say which is first`);
  };
  /** Shifts, and the signs that join bits: in WGSL each stands between single values, and none of them beside another. */
  const bits = () => {
    let left = additive();
    if (!isAny(['<<', '>>', '&', '|', '^'])) return left;
    const { text: op, line } = peek();
    if (!isPlain(left)) needsBrackets(line, op);
    do {
      next();
      left = { k: 'binary', op, left, right: unary(), line };
    } while (op.length === 1 && is(op));
    if (isAny(['<<', '>>', '&', '|', '^', '+', '-', '*', '/', '%'])) needsBrackets(line, op);
    return left;
  };
  const COMPARES = ['<', '>', '<=', '>=', '==', '!='];
  const compared = () => {
    const left = bits();
    if (!isAny(COMPARES)) return left;
    const { text: op, line } = next();
    const one = { k: 'binary', op, left, right: bits(), line };
    if (isAny(COMPARES)) needsBrackets(line, op);
    return one;
  };
  const expression = () => {
    let left = compared();
    if (!isAny(['&&', '||'])) return left;
    const { text: op, line } = peek();
    while (maybe(op)) left = { k: 'choice', op, left, right: compared(), line };
    if (isAny(['&&', '||'])) needsBrackets(line, op);
    return left;
  };

  /** let, const and var, as they stand in a function, and const outside of one. */
  const declaration = () => {
    const { text: how, line } = next();
    if (how === 'var' && is('<')) {
      next();
      if (!is('function')) throw new Refused(line, `var<${peek().text}> stands outside every function`);
      next();
      closes();
    }
    const one = { k: 'declare', how, name: name(), type: maybe(':') ? type() : null, value: maybe('=') ? expression() : null, line };
    if (how !== 'var' && !one.value) throw new Refused(line, `${how} ${one.name} has to be given its value where it is made`);
    if (!one.type && !one.value) throw new Refused(line, `var ${one.name} says neither its type nor its value`);
    return one;
  };
  /** What changes something, or calls a function: without the ; after it. */
  const simple = () => {
    const { line } = peek();
    if (is('let') || is('const') || is('var')) return declaration();
    if (is('_')) throw new Beyond(line, '_ = is more than this reader takes');
    const to = is('*') || is('&') ? unary() : postfix();
    if (isAny(['++', '--'])) return { k: 'assign', op: next().text[0], to, value: { k: 'number', type: 'aint', value: 1, line }, steps: true, line };
    if (isAny(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='])) return { k: 'assign', op: next().text.slice(0, -1), to, value: expression(), line };
    if (to.k === 'call') return { k: 'do', call: to, line };
    throw new Refused(line, `a line that does nothing: = or a call was wanted before ${peek().text || 'the end'}`);
  };
  const statement = () => {
    const { text, line } = peek();
    if (is('{')) return block();
    if (maybe(';')) return { k: 'block', all: [], line };
    if (maybe('if')) {
      const one = { k: 'if', test: expression(), yes: block(), no: null, line };
      if (maybe('else')) one.no = is('if') ? { k: 'block', all: [statement()], line: peek().line } : block();
      return one;
    }
    if (maybe('for')) {
      take('(');
      const begin = is(';') ? null : simple();
      take(';');
      if (is(';')) throw new Beyond(line, 'a for with nothing that ends it is more than this reader takes');
      const test = expression();
      take(';');
      const after = is(')') ? null : simple();
      if (after?.k === 'declare') throw new Refused(line, `the last part of a for changes something, and cannot begin with ${after.how}`);
      take(')');
      return { k: 'loop', begin, test, after, body: block(), line };
    }
    if (maybe('while')) return { k: 'loop', begin: null, test: expression(), after: null, body: block(), line };
    if (is('loop') || is('switch') || is('discard') || is('const_assert')) throw new Beyond(line, `${text} is more than this reader takes`);
    let one;
    if (maybe('return')) one = { k: 'return', value: is(';') ? null : expression(), line };
    else if (is('break') || is('continue')) one = { k: next().text, line };
    else one = simple();
    take(';');
    return one;
  };
  const block = () => {
    const { line } = take('{');
    const all = [];
    while (!is('}')) {
      if (peek().kind === 'end') throw new Refused(line, 'a { is never closed: look for a missing }');
      all.push(statement());
    }
    next();
    return { k: 'block', all, line };
  };
  /** What stands before a function, a parameter or a variable, each by its name with what is in its brackets. */
  const marks = () => {
    const all = {};
    while (maybe('@')) {
      const { text, line } = next();
      if (!['compute', 'workgroup_size', 'builtin', 'group', 'binding'].includes(text)) throw new Beyond(line, `@${text} is more than this reader takes`);
      if (all[text]) throw new Refused(line, `@${text} is said twice`);
      all[text] = text === 'compute' ? [] : args();
    }
    return all;
  };

  const tree = { constants: [], variables: [], functions: [] };
  while (peek().kind !== 'end') {
    if (maybe(';')) continue;
    const { line } = peek();
    const said = marks();
    const { text } = peek();
    if (is('const')) {
      tree.constants.push(declaration());
      take(';');
    } else if (maybe('var')) {
      const where = [];
      if (maybe('<')) {
        do where.push(next().text);
        while (maybe(','));
        closes();
      }
      const one = { name: name(), where, line, bound: !!(said.group && said.binding) };
      take(':');
      one.type = type();
      if (is('=')) throw new Beyond(line, 'a value for a variable outside every function is more than this reader takes');
      take(';');
      tree.variables.push(one);
    } else if (maybe('fn')) {
      const one = { name: name(), params: [], returns: null, marks: said, line };
      take('(');
      while (!is(')')) {
        const builtin = marks().builtin;
        const param = { line: peek().line, name: name(), builtin: builtin?.[0]?.name };
        take(':');
        one.params.push({ ...param, type: type() });
        if (!is(')')) take(',');
      }
      take(')');
      if (maybe('->')) one.returns = type();
      one.body = block();
      tree.functions.push(one);
    } else if (['struct', 'alias', 'override', 'enable', 'requires', 'diagnostic', 'const_assert'].includes(text)) throw new Beyond(line, `${text} is more than this reader takes`);
    else throw new Refused(line, `${text || 'the end'} cannot begin a line here: const, var or fn is wanted`);
  }
  return tree;
}

// ---- Types ---------------------------------------------------------------------------------------------------------------------------------
// A type is the name of a single value, { vec, of }, { array, n } (n null where it is as long as what is put in it), or { atomic }. A number
// written plainly has none yet: it is an `aint` or an `afloat`, exact, until it meets one that has.
const isScalar = (type) => typeof type === 'string';
const scalarOf = (type) => (isScalar(type) ? type : (type.of ?? type.atomic ?? scalarOf(type.array)));
const typeName = (type) =>
  isScalar(type) ? ({ aint: 'whole number', afloat: 'number' }[type] ?? type) : type.vec ? `vec${type.vec}<${typeName(type.of)}>` : type.atomic ? `atomic<${type.atomic}>` : `array<${typeName(type.array)}${type.n === null ? '' : `, ${type.n}`}>`;
const same = (one, other) => typeName(one) === typeName(other);
const isAbstract = (type) => type === 'aint' || type === 'afloat';
const partsOf = (type) => (type.vec ? type.vec : 1);
/** How many numbers lie between the beginning of one in a list and that of the next: a vec3 takes the room of four. */
const stride = (type) => (type.vec ? [0, 0, 2, 4, 4][type.vec] : type.array ? type.n * stride(type.array) : 1);
const KINDS = { f32: Float32Array, u32: Uint32Array, i32: Int32Array, bool: Uint8Array };

// ---- What a program leans on as it runs ------------------------------------------------------------------------------------------------
const F = Math.fround;
const HELP = {
  F,
  /** A whole number from an f32: cut off, and held to what an f32 can say of 32 bits. */
  toI: (x) => (x > 2147483520 ? 2147483520 : x > -2147483648 ? Math.trunc(x) | 0 : x === x ? -2147483648 : 0),
  toU: (x) => (x > 4294967040 ? 4294967040 : x > 0 ? Math.trunc(x) : 0),
  /** The nearest whole number, and of two as near the even one. */
  near: (x) => {
    const low = Math.floor(x), by = x - low;
    return by < 0.5 || (by === 0.5 && low % 2 === 0) ? low : by >= 0.5 ? low + 1 : x;
  },
  // By nothing, or past the end of the numbers there are, WGSL gives the number itself, and a rest of 0.
  divI: (a, b) => (b === 0 || (b === -1 && a === -2147483648) ? a : (a / b) | 0),
  divU: (a, b) => (b === 0 ? a : (a / b) >>> 0),
  restI: (a, b) => (b === 0 || b === -1 ? 0 : a % b | 0),
  restU: (a, b) => (b === 0 ? 0 : a % b),
};
const valueOf = (code) => new Function(...Object.keys(HELP), `return ${code}`)(...Object.values(HELP));
const written = (value) => (typeof value === 'number' && (value < 0 || Object.is(value, -0)) ? `(${Object.is(value, -0) ? '-0' : value})` : String(value));
const isShort = (code) => /^(?:[\w$.]+|\d[\d.]*e[-+]?\d+|\(-[\d.e+-]+\))$/.test(code);

/** Most rounds of one loop, and most of a whole program in one of its two runs: past the first it is taken to have no end, and past the
 *  second it is for a card, and too much for a processor. */
const ROUNDS = 1 << 20;
const MOST = 2 ** 31;
/** Most threads, and most room for a group, as WebGPU has them on every card. */
const LIMITS = { sides: [256, 256, 64], threads: 256, groups: 65535, table: 16384, lists: 8 };
const BUILTINS = {
  global_invocation_id: [{ vec: 3, of: 'u32' }, ['gx', 'gy', 'gz']],
  local_invocation_id: [{ vec: 3, of: 'u32' }, ['lx', 'ly', 'lz']],
  workgroup_id: [{ vec: 3, of: 'u32' }, ['wx', 'wy', 'wz']],
  num_workgroups: [{ vec: 3, of: 'u32' }, ['nx', 'ny', 'nz']],
  local_invocation_index: ['u32', ['li']],
};
const ASKED = 'gx,gy,gz,lx,ly,lz,wx,wy,wz,nx,ny,nz,li';

/** Reads a program, and gives back its entries as JavaScript, or says what is refused.
 *
 *  A value, while it is read, is { t, c, v }: its type, the JavaScript of each of its parts, and those parts themselves where they are known
 *  before it runs, as WGSL's const-expressions are. A place that can be written is { t, names } for a variable of a function, and
 *  { t, mem, at, plus } for what lies in a list. */
function compile(tree, plan) {
  const outside = new Map();
  let [made, out, scopes, now] = [0, [], [], null];
  const fresh = (word) => `${word}$${made++}`;
  const put = (code) => void out.push(code);
  /** What is written while something is read, by itself. */
  const apart = (read) => {
    const had = out;
    out = [];
    const value = read();
    const lines = out;
    out = had;
    return [value, lines];
  };
  const short = (code) => {
    if (isShort(code)) return code;
    const one = fresh('t');
    put(`const ${one}=${code};`);
    return one;
  };

  // ---- Values ----
  const known = (t, v) => ({ t, v, c: v.map(written) });
  /** A value made of others: known, where all of those are. */
  const from = (t, codes, others, line) => {
    if (!others.every((one) => one.v)) return { t, c: codes };
    const v = codes.map(valueOf).map((one) => (Object.is(one, -0) && scalarOf(t) !== 'f32' && scalarOf(t) !== 'afloat' ? 0 : one));
    for (const one of v) {
      if (typeof one === 'number' && !Number.isFinite(one)) throw new Refused(line, `this is no ${typeName(scalarOf(t))}, and it is known before the program runs`);
      if (scalarOf(t) === 'aint' && !Number.isSafeInteger(one)) throw new Beyond(line, 'a whole number so large is more than this reader takes');
    }
    return known(t, v);
  };
  const cannot = (line, wanted, one, what) => {
    const hint = scalarOf(wanted) === 'f32' && ['u32', 'i32'].includes(scalarOf(one.t)) ? ': write f32(…) round it' : ['u32', 'i32'].includes(scalarOf(wanted)) && !isAbstract(scalarOf(one.t)) && scalarOf(one.t) !== 'bool' ? `: write ${scalarOf(wanted)}(…) round it` : '';
    throw new Refused(line, `${what} takes a ${typeName(wanted)}, and is given a ${typeName(one.t)}${hint}`);
  };
  /** A value as another type, where WGSL does it by itself: only a number written plainly is. */
  const as = (one, wanted, line, what) => {
    if (same(one.t, wanted)) return one;
    const [had, to] = [scalarOf(one.t), scalarOf(wanted)];
    if (!isAbstract(had) || one.t.array || wanted.array || partsOf(one.t) !== partsOf(wanted) || to === 'bool' || (had === 'afloat' && !['f32', 'afloat'].includes(to))) cannot(line, wanted, one, what);
    return known(wanted, one.v.map((v) => {
      if ((to === 'u32' && (v < 0 || v > 4294967295)) || (to === 'i32' && (v < -2147483648 || v > 2147483647)) || (to === 'f32' && !Number.isFinite(F(v)))) throw new Refused(line, `${v} is no ${to}`);
      return to === 'f32' ? F(v) : v;
    }));
  };
  const withScalar = (type, of) => (type.vec ? { ...type, of } : of);
  /** A number written plainly, where nothing says what it is: i32, or f32 with a point. */
  const settled = (one, line) => {
    if (one.t.array) return one;
    const of = { aint: 'i32', afloat: 'f32' }[scalarOf(one.t)];
    return of ? as(one, withScalar(one.t, of), line, 'it') : one;
  };
  /** Values of one kind of number, as those that a sign joins have to be. */
  const alike = (all, line, what) => {
    if (all.some((one) => one.t.array || one.t.atomic)) throw new Refused(line, `${what} takes numbers, and is given a ${typeName(all.find((one) => one.t.array || one.t.atomic).t)}`);
    const kinds = all.map((one) => scalarOf(one.t));
    const of = kinds.find((one) => !isAbstract(one)) ?? (kinds.includes('afloat') ? 'afloat' : 'aint');
    const odd = kinds.find((one) => one !== of && !(isAbstract(one) && of !== 'bool' && (one === 'aint' || of === 'f32')));
    if (odd) throw new Refused(line, `${what} takes numbers of one kind, and is given a ${typeName(odd)} and a ${typeName(of)}${[odd, of].includes('f32') || odd === 'afloat' ? ': f32(…) makes an f32 of a whole number' : ''}`);
    return all.map((one) => as(one, withScalar(one.t, of), line, what));
  };

  // ---- Places ----
  const isPlace = (one) => 'names' in one || 'mem' in one;
  const load = (one, line) => {
    if (one.names) return { t: one.t, c: one.names };
    if (!one.mem) return one;
    if (one.t.atomic) throw new Refused(line, `${one.mem.name} holds atomics, and only atomicLoad and its like may look at one`);
    if (one.t.array) throw new Beyond(line, 'a whole list taken at once is more than this reader takes');
    const read = (k) => `${one.at}<0?${one.mem.of === 'bool' ? 'false' : 0}:${one.mem.js}[${one.at}+${one.plus + k}]${one.mem.of === 'bool' ? '!==0' : ''}`;
    return { t: one.t, c: Array.from({ length: partsOf(one.t) }, (_, k) => {
      const name = fresh('t');
      put(`const ${name}=${read(k)};`);
      return name;
    }) };
  };
  const store = (to, value, line) => {
    if (to.names) {
      if (to.fixed) throw new Refused(line, `${to.fixed} cannot be changed: it is no var`);
      // All its parts are worked out before the first of them is changed.
      const parts = to.names.length > 1 ? value.c.map((code) => (/^[\d(]/.test(code) && isShort(code) ? code : ((name) => (put(`const ${name}=${code};`), name))(fresh('t')))) : value.c;
      return to.names.forEach((name, k) => put(`${name}=${parts[k]};`));
    }
    if (!to.mem) throw new Refused(line, 'this cannot be changed: it is a value, and no place');
    if (to.t.atomic) throw new Refused(line, `${to.mem.name} holds atomics, and only atomicStore and its like may change one`);
    if (to.t.array) throw new Beyond(line, 'a whole list given at once is more than this reader takes');
    if (!to.mem.writes) throw new Refused(line, `${to.mem.name} can only be read${to.mem.space === 'storage' ? ': it says read, and not read_write' : ''}`);
    const parts = value.c.map(short);
    put(`if(${to.at}>=0){${parts.map((code, k) => `${to.mem.js}[${to.at}+${to.plus + k}]=${code};`).join('')}}`);
  };

  // ---- Signs ----
  const joined = (op, of, a, b, divisor, line) => {
    const isBits = ['&', '|', '^'].includes(op);
    if (of === 'bool') throw isBits ? new Beyond(line, `${op} between true and false is more than this reader takes`) : new Refused(line, `${op} cannot join true and false`);
    if (isBits) {
      if (of === 'f32' || of === 'afloat') throw new Refused(line, `${op} joins the bits of whole numbers, and this is a ${typeName(of)}`);
      return of === 'u32' ? `((${a}${op}${b})>>>0)` : `(${a}${op}${b})`;
    }
    if (op === '%' && (of === 'f32' || of === 'afloat')) throw new Beyond(line, '% of numbers with a point is more than this reader takes');
    if (of === 'f32') return `F(${a}${op}${b})`;
    if ((op === '/' || op === '%') && of !== 'afloat' && divisor === 0) throw new Refused(line, `${op} by 0, which is known before the program runs`);
    if (of === 'afloat') return `(${a}${op}${b})`;
    if (of === 'aint') return op === '/' ? `Math.trunc(${a}/${b})` : `(${a}${op}${b})`;
    const [end, help] = of === 'u32' ? ['>>>0', 'U'] : ['|0', 'I'];
    if (op === '*') return of === 'u32' ? `(Math.imul(${a},${b})>>>0)` : `Math.imul(${a},${b})`;
    if (op === '/') return divisor > 0 ? `(${a}/${b}${end})` : `div${help}(${a},${b})`;
    if (op === '%') return divisor > 0 ? (of === 'u32' ? `(${a}%${b})` : `(${a}%${b}|0)`) : `rest${help}(${a},${b})`;
    return `(${a}${op}${b}${end})`;
  };
  const shifted = (op, left, by, line) => {
    if (scalarOf(by.t) === 'aint') by = as(by, 'u32', line, op);
    if (!isScalar(left.t) || by.t !== 'u32') throw isScalar(left.t) && isScalar(by.t) ? new Refused(line, `${op} goes by a u32, and is given a ${typeName(by.t)}`) : new Beyond(line, `${op} of a vector is more than this reader takes`);
    if (left.t === 'aint' && !by.v) left = settled(left, line);
    if (!['u32', 'i32', 'aint'].includes(left.t)) throw new Refused(line, `${op} moves the bits of a whole number, and this is a ${typeName(left.t)}`);
    if (by.v?.[0] > 31) throw new Refused(line, `${op} by ${by.v[0]}, and a number has 32 bits`);
    if (left.t === 'aint') return from('aint', [op === '<<' ? `(${left.c[0]}*${2 ** by.v[0]})` : `Math.floor(${left.c[0]}/${2 ** by.v[0]})`], [left], line);
    const code = op === '>>' ? (left.t === 'u32' ? `(${left.c[0]}>>>${by.c[0]})` : `(${left.c[0]}>>${by.c[0]})`) : left.t === 'u32' ? `(${left.c[0]}<<${by.c[0]}>>>0)` : `(${left.c[0]}<<${by.c[0]})`;
    const one = from(left.t, [code], [left, by], line);
    if (one.v && op === '<<' && one.v[0] !== left.v[0] * 2 ** by.v[0]) throw new Refused(line, `${left.v[0]} << ${by.v[0]} is no ${left.t}`);
    return one;
  };
  const binary = (op, one, other, line) => {
    if (op === '<<' || op === '>>') return shifted(op, one, other, line);
    let [a, b] = alike([one, other], line, op);
    const of = scalarOf(a.t);
    if (['<', '>', '<=', '>=', '==', '!='].includes(op)) {
      if (!isScalar(a.t) || !isScalar(b.t)) throw new Beyond(line, `${op} between vectors is more than this reader takes`);
      if (of === 'bool' && !/^[=!]=$/.test(op)) throw new Refused(line, `${op} cannot compare true and false`);
      return from('bool', [`(${a.c[0]}${{ '==': '===', '!=': '!==' }[op] ?? op}${b.c[0]})`], [a, b], line);
    }
    const n = Math.max(partsOf(a.t), partsOf(b.t));
    if ((a.t.vec && b.t.vec && a.t.vec !== b.t.vec) || (n > 1 && ['&', '|', '^'].includes(op) && !same(a.t, b.t))) throw new Refused(line, `${op} cannot join a ${typeName(a.t)} and a ${typeName(b.t)}`);
    // A single number beside a vector goes with each of its parts.
    const spread = (each) => (partsOf(each.t) === n ? each : { t: { vec: n, of }, c: Array(n).fill(short(each.c[0])), ...(each.v ? { v: Array(n).fill(each.v[0]) } : {}) });
    [a, b] = [spread(a), spread(b)];
    return from(a.t, a.c.map((code, k) => joined(op, of, code, b.c[k], b.v?.[k], line)), [a, b], line);
  };

  // ---- Built-ins ----
  /** Each part by itself, of values of one kind: `needs` says which kinds of number it is for. */
  const eachPart = (all, line, name, needs, code) => {
    const like = alike(all, line, name);
    const of = scalarOf(like[0].t);
    if (!needs.includes({ aint: 'i32', afloat: 'f32' }[of] ?? of) && !(of === 'aint' && needs === 'f32')) throw new Refused(line, `${name} is for ${needs === 'f32' ? 'an f32' : 'numbers'}, and is given a ${typeName(like[0].t)}`);
    if (like.some((one) => !same(one.t, like[0].t))) throw new Refused(line, `${name} takes values of one type, and is given a ${like.map((one) => typeName(one.t)).join(' and a ')}`);
    const ready = needs === 'f32' && of !== 'f32' ? like.map((one) => as(one, withScalar(one.t, 'f32'), line, name)) : like.map((one) => settled(one, line));
    const kind = scalarOf(ready[0].t);
    return from(ready[0].t, ready[0].c.map((_, k) => code(...ready.map((one) => short(one.c[k])), kind)), ready, line);
  };
  const ANY = 'f32 i32 u32';
  const CALLS = {
    abs: [1, (all, line) => eachPart(all, line, 'abs', ANY, (x, of) => (of === 'u32' ? x : of === 'i32' ? `(Math.abs(${x})|0)` : `Math.abs(${x})`))],
    exp: [1, (all, line) => eachPart(all, line, 'exp', 'f32', (x) => `F(Math.exp(${x}))`)],
    sqrt: [1, (all, line) => eachPart(all, line, 'sqrt', 'f32', (x) => `F(Math.sqrt(${x}))`)],
    floor: [1, (all, line) => eachPart(all, line, 'floor', 'f32', (x) => `Math.floor(${x})`)],
    ceil: [1, (all, line) => eachPart(all, line, 'ceil', 'f32', (x) => `Math.ceil(${x})`)],
    round: [1, (all, line) => eachPart(all, line, 'round', 'f32', (x) => `near(${x})`)],
    fract: [1, (all, line) => eachPart(all, line, 'fract', 'f32', (x) => `F(${x}-Math.floor(${x}))`)],
    min: [2, (all, line) => eachPart(all, line, 'min', ANY, (a, b) => `(${b}<${a}?${b}:${a})`)],
    max: [2, (all, line) => eachPart(all, line, 'max', ANY, (a, b) => `(${a}<${b}?${b}:${a})`)],
    clamp: [3, ([one, low, high], line) => {
      if (low.v && high.v && low.v.some((v, k) => v > high.v[k])) throw new Refused(line, `clamp from ${low.v} to ${high.v}: the lower end is above the upper`);
      return CALLS.min[1]([CALLS.max[1]([one, low], line), high], line);
    }],
    fma: [3, (all, line) => eachPart(all, line, 'fma', 'f32', (a, b, c) => `F(${a}*${b}+${c})`)],
    dot: [2, (all, line) => {
      const [a, b] = alike(all, line, 'dot').map((one) => settled(one, line));
      if (!a.t.vec || !same(a.t, b.t)) throw new Refused(line, `dot takes two vectors of one type, and is given a ${typeName(a.t)} and a ${typeName(b.t)}`);
      const parts = a.c.map((_, k) => ({ t: a.t.of, c: [a.c[k]], ...(a.v ? { v: [a.v[k]] } : {}) }));
      return parts.map((one, k) => binary('*', one, { t: b.t.of, c: [b.c[k]], ...(b.v ? { v: [b.v[k]] } : {}) }, line)).reduce((sum, one) => binary('+', sum, one, line));
    }],
    select: [3, ([no, yes, test], line) => {
      if (test.t !== 'bool') throw test.t.vec ? new Beyond(line, 'select by a vector is more than this reader takes') : new Refused(line, `select chooses by true or false, last, and is given a ${typeName(test.t)}`);
      const [a, b] = alike([no, yes], line, 'select').map((one) => settled(one, line));
      if (!same(a.t, b.t)) throw new Refused(line, `select chooses between two of one type, and is given a ${typeName(a.t)} and a ${typeName(b.t)}`);
      const by = short(test.c[0]);
      return from(a.t, a.c.map((code, k) => `(${by}?${b.c[k]}:${code})`), [a, b, test], line);
    }],
  };
  const ATOMICS = {
    atomicLoad: null, atomicStore: (_, v) => v, atomicExchange: (_, v) => v, atomicAdd: (had, v) => `${had}+${v}`, atomicSub: (had, v) => `${had}-${v}`,
    atomicMax: (had, v) => `${had}<${v}?${v}:${had}`, atomicMin: (had, v) => `${v}<${had}?${v}:${had}`, atomicAnd: (had, v) => `${had}&${v}`, atomicOr: (had, v) => `${had}|${v}`, atomicXor: (had, v) => `${had}^${v}`,
  };
  const pointed = (node, name) => {
    if (node?.k !== 'address') throw new Refused(node?.line, `${name} takes the address of a place, written with & before it`);
    const place = visit(node.of);
    if (!place.mem) throw new Refused(node.line, '& stands before a place in a list, and this is none');
    return place;
  };
  const atomic = ({ name, args, line }) => {
    if (args.length !== (name === 'atomicLoad' ? 1 : 2)) throw new Refused(line, `${name} takes ${name === 'atomicLoad' ? 'one thing' : 'two things'}, and is given ${args.length}`);
    const { t, mem, at, plus } = pointed(args[0], name);
    if (!t.atomic) throw new Refused(line, `${name} is for an atomic, and ${mem.name} is given as a ${typeName(t)}`);
    const value = args[1] && as(read(args[1]), t.atomic, line, name);
    const by = value && short(value.c[0]);
    const had = fresh('t');
    put(`const ${had}=${at}<0?0:${mem.js}[${at}+${plus}];`);
    if (value) put(`if(${at}>=0)${mem.js}[${at}+${plus}]=${ATOMICS[name](had, by)};`);
    return name === 'atomicStore' ? null : { t: t.atomic, c: [had] };
  };

  const zero = (type) => known(type, Array(partsOf(type)).fill(scalarOf(type) === 'bool' ? false : 0));
  const converted = (one, to, line) => {
    const had = scalarOf(one.t);
    if (had === 'afloat' && (to === 'i32' || to === 'u32') && !one.v.every(Number.isInteger)) throw new Beyond(line, `${to}(${one.v}) is more than this reader takes`);
    if (isAbstract(had) && to !== 'bool') return as(had === 'afloat' && to !== 'f32' ? { ...one, t: withScalar(one.t, 'aint') } : one, withScalar(one.t, to), line, `${to}(…)`);
    const code = { f32: (x) => (had === 'bool' ? `(${x}?1:0)` : `F(${x})`), i32: (x) => (had === 'f32' ? `toI(${x})` : had === 'bool' ? `(${x}?1:0)` : `(${x}|0)`), u32: (x) => (had === 'f32' ? `toU(${x})` : had === 'bool' ? `(${x}?1:0)` : `(${x}>>>0)`), bool: (x) => `(${x}!==0)` }[to];
    return had === to ? one : from(withScalar(one.t, to), one.c.map(code), [one], line);
  };
  /** f32(x), vec2f(x, y), array<f32, 4>(…): a value made by its type's name. */
  const make = ({ type, args, line }) => {
    if ((type.name === 'array' || /^vec\d$/.test(type.name)) && !type.args.length) throw new Beyond(line, `${type.name}(…) that does not say what it is of is more than this reader takes`);
    const t = typed(type);
    if (t.atomic || t.n === null) throw new Refused(line, `a ${typeName(t)} cannot be made as a value`);
    if (!args.length) throw new Beyond(line, `${typeName(t)}() with nothing in it is more than this reader takes`);
    const all = args.map(read);
    if (t.array) {
      if (all.length !== t.n) throw new Refused(line, `${typeName(t)} needs ${t.n} values, and is given ${all.length}`);
      const parts = all.map((one) => as(one, t.array, line, typeName(t)));
      return { t, c: parts.flatMap((one) => one.c), ...(parts.every((one) => one.v) ? { v: parts.flatMap((one) => one.v) } : {}) };
    }
    if (all.some((one) => one.t.array)) throw new Refused(line, `${typeName(t)} cannot be made of a list`);
    if (isScalar(t)) {
      if (all.length !== 1 || !isScalar(all[0].t)) throw new Refused(line, `${t}(…) is made of one number`);
      return converted(all[0], t, line);
    }
    const [one] = all;
    if (all.length === 1 && partsOf(one.t) === t.vec) return converted(one, t.of, line);
    const parts = all.map((each) => as(each, withScalar(each.t, t.of), line, typeName(t)));
    if (all.length === 1 && isScalar(one.t)) return { t, c: Array(t.vec).fill(short(parts[0].c[0])), ...(parts[0].v ? { v: Array(t.vec).fill(parts[0].v[0]) } : {}) };
    const count = parts.reduce((sum, each) => sum + partsOf(each.t), 0);
    if (count !== t.vec) throw new Refused(line, `${typeName(t)} needs ${t.vec} numbers, and is given ${count}`);
    return { t, c: parts.flatMap((each) => each.c), ...(parts.every((each) => each.v) ? { v: parts.flatMap((each) => each.v) } : {}) };
  };

  // ---- Names and calls ----
  const lookup = (word) => scopes.findLast((one) => one.has(word))?.get(word) ?? outside.get(word);
  /** Reads something outside every function as if nothing else had begun. */
  const outsideAll = (does) => {
    const had = [out, scopes, now];
    [out, scopes, now] = [[], [], null];
    const value = does();
    [out, scopes, now] = had;
    return value;
  };
  const listed = (name, value) => {
    const of = scalarOf(value.t);
    const mem = { name, js: fresh('list'), of, space: 'function', writes: true };
    const laid = (t, c) => (t.array ? Array.from({ length: t.n }, (_, k) => laid(t.array, c.slice((k * c.length) / t.n, ((k + 1) * c.length) / t.n))).flat() : [...c, ...Array(stride(t) - c.length).fill('0')]);
    return { place: { t: value.t, mem, at: '0', plus: 0 }, code: `const ${mem.js}=new ${KINDS[of].name}([${laid(value.t, value.c).join()}]);` };
  };
  const constant = (one) => {
    if (one.ready) return one.ready;
    if (one.busy) throw new Refused(one.line, `const ${one.name} is made of itself`);
    one.busy = true;
    one.ready = outsideAll(() => {
      const value = read(one.value);
      const kept = one.type ? as(value, typed(one.type), one.line, `const ${one.name}`) : value;
      if (!kept.v) throw new Refused(one.line, `const ${one.name} has to be known before the program runs: use let`);
      if (!kept.t.array) return kept;
      const { place, code } = listed(one.name, kept);
      place.mem.writes = false;
      lists.push(code);
      return place;
    });
    return one.ready;
  };
  const lists = [];
  const called = (node) => {
    const { name, args, line } = node;
    const own = lookup(name);
    if (own && own.k !== 'function') throw new Refused(line, `${name} is no function here: it is a ${own.k === 'const' ? 'const' : 'variable'} of that name`);
    if (own) {
      const fn = functionOf(own);
      node.fn = fn;
      if (fn.marks.compute) throw new Refused(line, `${name} is an entry, and only run starts it`);
      if (args.length !== fn.takes.length) throw new Refused(line, `${name} takes ${fn.takes.length}, and is given ${args.length}`);
      const given = args.map((one, k) => as(read(one), fn.takes[k], one.line, name).c.map(short)).flat();
      if (fn.waits) now.waits = true;
      const code = `${fn.waits ? 'yield* ' : ''}${fn.js}(${given.join()})`;
      if (!fn.gives) return put(`${code};`), null;
      if (isScalar(fn.gives)) {
        const one = fresh('t');
        put(`const ${one}=${code};`);
        return { t: fn.gives, c: [one] };
      }
      put(`${code};`);
      const c = Array.from({ length: fn.gives.vec }, () => fresh('t'));
      c.forEach((one, k) => put(`const ${one}=back[${k}]${fn.gives.of === 'bool' ? '!==0' : ''};`));
      return { t: fn.gives, c };
    }
    if (Object.hasOwn(ATOMICS, name)) return atomic(node);
    if (name === 'workgroupBarrier') {
      if (args.length) throw new Refused(line, 'workgroupBarrier() takes nothing');
      now.waits = true;
      return put('yield;'), null;
    }
    if (name === 'arrayLength') {
      const { t, mem } = pointed(args[0], name);
      if (args.length !== 1 || t.n !== null || !t.array) throw new Refused(line, 'arrayLength takes the address of one list that is as long as what is put in it');
      return { t: 'u32', c: [mem.length] };
    }
    if (!Object.hasOwn(CALLS, name)) throw OTHERS.has(name) ? new Beyond(line, `${name} is more than this reader takes`) : new Refused(line, `nothing is called ${name} here: is it spelled as it was made?`);
    const [takes, does] = CALLS[name];
    if (args.length !== takes) throw new Refused(line, `${name} takes ${takes}, and is given ${args.length}`);
    return does(args.map(read), line);
  };

  // ---- Expressions ----
  const visit = (node) => {
    const { line } = node;
    switch (node.k) {
      case 'number':
        return isAbstract(node.type) || node.type === 'bool' ? (node.type === 'aint' && !Number.isSafeInteger(node.value) ? from('aint', [String(node.value)], [], line) : known(node.type, [node.value])) : as(known(node.type === 'f32' ? 'afloat' : 'aint', [node.value]), node.type, line, node.type);
      case 'name': {
        const found = lookup(node.name);
        if (!found || found.k === 'function') throw new Refused(line, found ? `${node.name} is a function: call it with ()` : `nothing is called ${node.name} here`);
        node.made = found;
        return found.k === 'const' && !found.place ? constant(found) : found.place;
      }
      case 'make':
        return make(node);
      case 'call': {
        const one = called(node);
        if (!one) throw new Refused(line, `${node.name} gives nothing back, so it stands on a line of its own`);
        return one;
      }
      case 'address':
        throw new Refused(line, '& stands in what an atomic or arrayLength takes, and nowhere else here');
      case 'member': {
        const of = visit(node.of);
        const set = ['xyzw', 'rgba'].find((letters) => [...node.name].every((one) => letters.includes(one)));
        const picks = set ? [...node.name].map((one) => set.indexOf(one)) : [];
        if (!of.t.vec) throw new Refused(line, `.${node.name} is a part of a vector, and this is a ${typeName(of.t)}`);
        if (!set || picks.length > 4 || picks.some((k) => k >= of.t.vec)) throw new Refused(line, `a ${typeName(of.t)} has no .${node.name}`);
        if (picks.length === 1 && of.names) return { ...of, t: of.t.of, names: [of.names[picks[0]]] };
        if (picks.length === 1 && of.mem) return { ...of, t: of.t.of, plus: of.plus + picks[0] };
        const value = load(of, line);
        return { t: picks.length === 1 ? of.t.of : { vec: picks.length, of: of.t.of }, c: picks.map((k) => value.c[k]), ...(value.v ? { v: picks.map((k) => value.v[k]) } : {}) };
      }
      case 'index': {
        const of = visit(node.of);
        const by = read(node.at);
        if (!['aint', 'i32', 'u32'].includes(by.t)) throw new Refused(line, `a place is a whole number, and this is a ${typeName(by.t)}`);
        const n = of.t.vec ?? of.t.n;
        if (!of.t.array && !of.t.vec) throw new Refused(line, `a ${typeName(of.t)} has no places to pick`);
        if (by.v && (by.v[0] < 0 || (n !== null && by.v[0] >= n))) throw new Refused(line, `place ${by.v[0]} is outside a ${typeName(of.t)}`);
        if (of.t.vec) {
          if (!by.v) throw new Beyond(line, 'a part of a vector picked as the program runs is more than this reader takes');
          return visit({ k: 'member', of: node.of, name: 'xyzw'[by.v[0]], line });
        }
        if (!of.mem) throw new Beyond(line, 'a place of a list that has no name is more than this reader takes');
        const [which, size] = [short(by.c[0]), stride(of.t.array)];
        const at = `(${which}>>>0)<${n ?? of.mem.length}?${which}:past(${which},${n ?? of.mem.length},${line})`;
        return { t: of.t.array, mem: of.mem, at: short(`${of.at === '0' ? '' : `${of.at}+`}(${at})${size === 1 ? '' : `*${size}`}`), plus: of.plus };
      }
      case 'unary': {
        const one = read(node.of);
        const of = scalarOf(one.t);
        if (one.t.array) throw new Refused(line, `${node.op} is not for a list`);
        if (node.op === '!') {
          if (one.t !== 'bool') throw one.t.vec && of === 'bool' ? new Beyond(line, '! of a vector is more than this reader takes') : new Refused(line, `! is for true or false, and this is a ${typeName(one.t)}`);
          return from('bool', [`!${one.c[0]}`].map((code) => `(${code})`), [one], line);
        }
        if (node.op === '~') {
          if (!['i32', 'u32'].includes(of)) throw of === 'aint' ? new Beyond(line, '~ of a number written plainly is more than this reader takes') : new Refused(line, `~ is for whole numbers, and this is a ${typeName(one.t)}`);
          return from(one.t, one.c.map((code) => (of === 'u32' ? `(~${code}>>>0)` : `(~${code})`)), [one], line);
        }
        if (of === 'u32' || of === 'bool') throw new Refused(line, `- before a ${of}: ${of === 'u32' ? 'it has no numbers below 0' : 'it is true or false'}`);
        return from(one.t, one.c.map((code) => (of === 'i32' ? `(-${code}|0)` : `(-${code})`)), [one], line);
      }
      case 'binary': {
        const left = read(node.left);
        return binary(node.op, left, read(node.right), line);
      }
      case 'choice': {
        const left = read(node.left);
        const [right, lines] = apart(() => read(node.right));
        if (left.t !== 'bool' || right.t !== 'bool') throw new Refused(line, `${node.op} joins true and false, and this is a ${typeName(left.t === 'bool' ? right.t : left.t)}`);
        if (!lines.length) return from('bool', [`(${left.c[0]}${node.op}${right.c[0]})`], [left, right], line);
        // The right side is looked at only where the left does not settle it, so what it reads is read there alone.
        const one = fresh('t');
        put(`let ${one}=${left.c[0]};if(${node.op === '&&' ? '' : '!'}${one}){${lines.join('')}${one}=${right.c[0]};}`);
        return { t: 'bool', c: [one] };
      }
    }
    throw new Beyond(line, 'this is more than this reader takes');
  };
  /** An expression as a value: what stands at a place is taken from there. */
  const read = (node) => {
    const one = visit(node);
    if (one.mem && one.t.array) throw new Beyond(node.line, 'a whole list taken at once is more than this reader takes');
    return isPlace(one) ? load(one, node.line) : one;
  };

  const typed = ({ name, args, line }) => {
    if (['f32', 'i32', 'u32', 'bool'].includes(name) && !args.length) return name;
    const vec = /^vec([234])([fiu])?$/.exec(name);
    if (vec && (vec[2] ? !args.length : args.length === 1)) {
      const of = vec[2] ? `${vec[2]}32` : typed(args[0]);
      if (!isScalar(of)) throw new Refused(line, `a vector is of single numbers, and not of a ${typeName(of)}`);
      return { vec: Number(vec[1]), of };
    }
    if (name === 'atomic' && args.length === 1) {
      const of = typed(args[0]);
      if (of !== 'u32' && of !== 'i32') throw new Refused(line, `an atomic is a u32 or an i32, and not a ${typeName(of)}`);
      return { atomic: of };
    }
    if (name === 'array' && args.length) {
      const of = typed(args[0]);
      if (of.n === null) throw new Refused(line, 'a list of lists says how long each of them is');
      if (args.length === 1) return { array: of, n: null };
      const n = outsideAll(() => read(args[1]));
      if (!n.v || !['aint', 'i32', 'u32'].includes(n.t) || n.v[0] < 1) throw new Refused(line, 'a list is as long as a whole number above 0 that is known before the program runs');
      return { array: of, n: n.v[0] };
    }
    throw OTHERS.has(name) || name === 'ptr' || /^(?:texture|sampler|mat)/.test(name) ? new Beyond(line, `the type ${name} is more than this reader takes`) : new Refused(line, `there is no type ${name}${args.length ? ' with that in its < >' : ''}`);
  };

  // ---- Statements ----
  const declare = (word, one, line) => {
    if (scopes.at(-1).has(word)) throw new Refused(line, `${word} is made twice here`);
    scopes.at(-1).set(word, one);
  };
  const scoped = (does) => {
    scopes.push(new Map());
    does();
    scopes.pop();
  };
  const loops = [];
  const statement = (node) => {
    const { k, line } = node;
    if (k === 'block') return put('{'), scoped(() => node.all.forEach(statement)), put('}');
    if (k === 'declare') {
      const { how, name } = node;
      const wanted = node.type && typed(node.type);
      if (wanted?.atomic || wanted?.n === null) throw new Refused(line, `${name} cannot be a ${typeName(wanted)} in a function`);
      let value = node.value ? read(node.value) : wanted.array ? { t: wanted, c: Array(countOf(wanted)).fill('0') } : zero(wanted);
      if (wanted) value = as(value, wanted, line, name);
      if (how === 'const') {
        if (!value.v) throw new Refused(line, `const ${name} has to be known before the program runs: use let`);
        if (!value.t.array) return declare(name, (node.made = { k: 'const', place: value, how }), line);
      }
      value = settled(value, line);
      if (value.t.array) {
        const { place, code } = listed(name, value);
        place.mem.writes = how === 'var';
        put(code);
        return declare(name, (node.made = { k: 'variable', place, how }), line);
      }
      const names = value.c.map(() => fresh(name.replace(/[^\w]/g, '_')));
      names.forEach((one, at) => put(`${how === 'var' ? 'let' : 'const'} ${one}=${value.c[at]};`));
      return declare(name, (node.made = { k: 'variable', how, place: { t: value.t, names, ...(how === 'var' ? {} : { fixed: name }) } }), line);
    }
    if (k === 'assign') {
      const to = visit(node.to);
      if (to.t.vec && node.to.k === 'member') throw new Refused(line, 'only one part of a vector is changed at a time');
      if (!node.op) return store(to, as(read(node.value), to.t.atomic ?? to.t, line, 'this place'), line);
      if (node.steps && to.t !== 'i32' && to.t !== 'u32') throw new Refused(line, `${node.op}${node.op} is for a whole number, and this is a ${typeName(to.t)}`);
      if (!isPlace(to)) store(to, to, line);
      const had = load(to, line);
      return store(to, as(binary(node.op, had, read(node.value), line), to.t, line, 'this place'), line);
    }
    if (k === 'do') {
      const { name } = node.call;
      if (called(node.call) && !lookup(name) && !Object.hasOwn(ATOMICS, name)) throw new Refused(line, `${name} only gives a value back, and nothing is done with it`);
      return undefined;
    }
    const tested = (test, what) => {
      const one = read(test);
      if (one.t !== 'bool') throw new Refused(test.line, `${what} asks true or false, and this is a ${typeName(one.t)}`);
      return one.c[0];
    };
    if (k === 'if') {
      put(`if(${tested(node.test, 'if')})`);
      statement(node.yes);
      if (node.no) put('else'), statement(node.no);
      return undefined;
    }
    if (k === 'loop') {
      const [count, label] = [fresh('round'), fresh('loop')];
      put('{');
      scoped(() => {
        if (node.begin) statement(node.begin);
        put(`let ${count}=0;${label}:for(;;){if(++${count}>${ROUNDS})endless(${line});`);
        put(`if(!${tested(node.test, 'a loop')})break;`);
        loops.push(label);
        put(`${label}b:`);
        statement(node.body);
        loops.pop();
        if (node.after) statement(node.after);
        put(`}rounds+=${count};`);
      });
      return put('}');
    }
    if (k === 'break' || k === 'continue') {
      if (!loops.length) throw new Refused(line, `${k} stands in a loop, and this is in none`);
      return put(`break ${loops.at(-1)}${k === 'break' ? '' : 'b'};`);
    }
    // A return.
    if (!now.gives !== !node.value) throw new Refused(line, now.gives ? `${now.name} gives a ${typeName(now.gives)}, and returns nothing here` : `${now.name} says nothing of what it gives back: write -> and its type before the {`);
    if (!node.value) return put('return;');
    const value = as(read(node.value), now.gives, line, `what ${now.name} gives back`);
    if (value.c.length === 1) return put(`return ${value.c[0]};`);
    value.c.map(short).forEach((code, at) => put(`back[${at}]=${code};`));
    return put('return;');
  };
  const countOf = (type) => (type.array ? type.n * countOf(type.array) : partsOf(type));
  /** Whether what stands after a statement can be come to. */
  const goesOn = ({ k, all, yes, no }) => (k === 'block' ? all.every(goesOn) : k === 'if' ? !no || goesOn(yes) || goesOn(no) : k !== 'return');

  const texts = [];
  const functionOf = (fn) => {
    if (fn.js) return fn;
    if (fn.busy) throw new Refused(fn.line, `${fn.name} comes to call itself, which WGSL does not have`);
    fn.busy = true;
    const isEntry = !!fn.marks.compute;
    fn.gives = fn.returns && typed(fn.returns);
    if (fn.gives && isEntry) throw new Refused(fn.line, `${fn.name} is an entry, and gives nothing back`);
    if (fn.gives && (fn.gives.array || fn.gives.atomic)) throw new Beyond(fn.line, `a function that gives back a ${typeName(fn.gives)} is more than this reader takes`);
    if (isEntry !== !!fn.marks.workgroup_size) throw new Refused(fn.line, isEntry ? `${fn.name} does not say how many threads a group of it has: @workgroup_size(…)` : `${fn.name} has @workgroup_size and no @compute`);
    if (fn.returns && goesOn(fn.body)) throw new Refused(fn.line, `${fn.name} can come to its end without giving a ${typeName(fn.gives)} back`);
    const had = [out, scopes, now, loops.splice(0)];
    [out, scopes, now] = [[], [new Map()], fn];
    const names = [];
    fn.takes = fn.params.map(({ name, type, builtin, line }) => {
      const t = typed(type);
      if (t.array || t.atomic) throw new Refused(line, `${name} cannot be a ${typeName(t)}: a function is given numbers and vectors`);
      if (isEntry && !Object.hasOwn(BUILTINS, builtin ?? '')) throw builtin ? new Beyond(line, `@builtin(${builtin}) is more than this reader takes`) : new Refused(line, `${name} says nothing of what it is: an entry is given only what @builtin names`);
      if (!isEntry && builtin) throw new Refused(line, `@builtin is for what an entry is given, and ${fn.name} is none`);
      if (isEntry && !same(BUILTINS[builtin][0], t)) throw new Refused(line, `${builtin} is a ${typeName(BUILTINS[builtin][0])}, and not a ${typeName(t)}`);
      const own = isEntry ? BUILTINS[builtin][1] : Array.from({ length: partsOf(t) }, () => fresh('p'));
      names.push(...own);
      declare(name, { k: 'variable', how: 'param', builtin, place: { t, names: own, fixed: name } }, line);
      return t;
    });
    if (isEntry && new Set(fn.params.map((one) => one.builtin)).size < fn.params.length) throw new Refused(fn.line, `${fn.name} is given one @builtin twice`);
    // The body's own names stand beside the parameters: none may be made twice.
    fn.body.all.forEach(statement);
    const js = fresh(isEntry ? 'entry' : 'own');
    texts.push(`function${fn.waits ? '*' : ''} ${js}(${isEntry ? ASKED : names.join()}){${out.join('\n')}}`);
    [out, scopes, now] = had;
    loops.push(...had[3]);
    fn.js = js;
    return fn;
  };

  // ---- The whole ----
  for (const one of [...tree.constants.map((each) => Object.assign(each, { k: 'const' })), ...tree.variables.map((each) => Object.assign(each, { k: 'variable' })), ...tree.functions.map((each) => Object.assign(each, { k: 'function' }))]) {
    if (outside.has(one.name)) throw new Refused(one.line, `${one.name} is made twice`);
    outside.set(one.name, one);
  }
  const memories = [];
  let table = 0;
  for (const one of tree.variables) {
    const { name, where, line } = one;
    const space = where[0];
    if (space === 'private') throw new Beyond(line, 'var<private> is more than this reader takes');
    if (!['storage', 'uniform', 'workgroup'].includes(space)) throw new Refused(line, `var ${name} says nothing of where it is: write var<storage, read>, var<uniform> or var<workgroup>`);
    const t = typed(one.type);
    const said = plan.buffers.find((each) => each.name === name);
    if (space === 'workgroup') {
      if (one.bound) throw new Refused(line, `${name} is of a group, and has no @group and @binding`);
      if (t.n === null) throw new Refused(line, `${name} is on the group's table, and has to say how long it is`);
      table += Math.ceil((stride(t) * 4) / 16) * 16;
      if (table > LIMITS.table) throw new Refused(line, `a group's table holds ${LIMITS.table} bytes, and ${name} goes past them`);
    } else {
      if (!one.bound) throw new Refused(line, `${name} needs @group and @binding before it`);
      // What the page finds is what a card is handed, and it finds a variable that stands on one line.
      if (!said || said.line !== line) throw new Refused(line, `${name} is not found by the page: write it with its @group, its @binding and its type on one line`);
      if (scalarOf(t) === 'bool') throw new Refused(line, `${name} cannot hold true and false: use u32`);
      if (space === 'uniform' && !isScalar(t)) throw new Beyond(line, `a uniform that is a ${typeName(t)} is more than this reader takes`);
      if (space === 'uniform' && where.length > 1) throw new Refused(line, `${name} is a uniform, which says nothing of reading and writing`);
      if (JSON.stringify(t).includes('atomic') && where[1] !== 'read_write') throw new Refused(line, `${name} holds atomics, so it has to say read_write`);
      if (plan.buffers.find((each) => each.group === said.group && each.binding === said.binding) !== said) throw new Refused(line, `${name} has the @group and @binding of another`);
      if (said.group > 3) throw new Refused(line, `@group(${said.group}): a card has 0 to 3`);
      const needs = t.n === null ? stride(t.array) : stride(t);
      const has = Math.max(1, plan.fills.get(name)?.length ?? 1);
      if (space === 'storage' && has < needs) throw new Refused(line, `${name} is a ${typeName(t)} and needs ${needs} numbers, and //! ${name} gives it ${has}`);
      one.length = t.n === null ? Math.floor(has / stride(t.array)) : null;
    }
    const mem = { name, js: fresh('mem'), of: scalarOf(t), space, writes: space === 'workgroup' || where[1] === 'read_write', length: String(one.length) };
    memories.push({ ...mem, words: space === 'workgroup' ? stride(t) : 0 });
    one.place = { t, mem, at: '0', plus: 0 };
  }
  if (tree.variables.filter((one) => one.where[0] === 'storage').length > LIMITS.lists) throw new Refused(tree.variables.at(-1).line, `a program is handed at most ${LIMITS.lists} lists, and this has more`);
  for (const one of tree.constants) constant(outside.get(one.name));
  tree.functions.forEach(functionOf);
  tree.functions.forEach((fn) => evenly(fn));

  const entries = new Map();
  for (const fn of tree.functions.filter((one) => one.marks.compute)) {
    const sides = fn.marks.workgroup_size.map((one) => outsideAll(() => read(one)));
    if (!sides.length || sides.length > 3 || sides.some((one) => !one.v || !['aint', 'i32', 'u32'].includes(one.t) || one.v[0] < 1)) throw new Refused(fn.line, '@workgroup_size takes one to three whole numbers above 0');
    const [x, y = 1, z = 1] = sides.map((one) => one.v[0]);
    if ([x, y, z].some((one, k) => one > LIMITS.sides[k]) || x * y * z > LIMITS.threads) throw new Refused(fn.line, `a group of ${[x, y, z].join(' by ')} is more than the ${LIMITS.threads} threads every card has`);
    entries.set(fn.name, { js: fn.js, waits: !!fn.waits, sides: [x, y, z] });
  }
  const tables = memories.filter((one) => one.space === 'workgroup');
  const code = `'use strict';
const {${Object.keys(HELP).join()}}=help;
${memories.map((one) => `const ${one.js}=${one.space === 'workgroup' ? `new ${KINDS[one.of].name}(${one.words})` : `held.get(${JSON.stringify(one.name)})`};`).join('\n')}
${lists.join('\n')}
const back=new Float64Array(4);
let rounds=0;
${texts.join('\n')}
return{${[...entries].map(([name, { js, waits, sides: [x, y, z] }]) => {
    const asked = `(wx*${x}+li%${x},wy*${y}+(li/${x}|0)%${y},wz*${z}+(li/${x * y}|0),li%${x},(li/${x}|0)%${y},li/${x * y}|0,wx,wy,wz,nx,ny,nz,li)`;
    const inOrder = (does) => `for(let n=0;n<${x * y * z};n++){const li=turned?${x * y * z - 1}-n:n;${does}}`;
    return `${JSON.stringify(name)}(nx,ny,nz,turned,weighed){
const groups=nx*ny*nz;
for(let g=0;g<groups;g++){
const G=turned?groups-1-g:g,wx=G%nx,wy=(G/nx|0)%ny,wz=G/(nx*ny)|0;
${tables.map((one) => `${one.js}.fill(0);`).join('')}
if(g===0)rounds=0;
${waits ? `const all=[];${inOrder(`all[li]=${js}${asked};`)}
for(let left=${x * y * z};left;){let ended=0;${inOrder('if(all[li].next().done)ended++;')}if(ended&&ended!==left)stuck();left-=ended;}` : inOrder(`${js}${asked};`)}
if(g===0)weighed((rounds+${x * y * z})*groups);
}}`;
  }).join(',\n')}};`;
  return { entries, make: new Function('help', 'held', 'past', 'endless', 'stuck', code) };
}

// ---- Whether all threads of a group come to a barrier -----------------------------------------------------------------------------------
// WGSL refuses a barrier that only some threads of a group might come to, before the program runs. So does this, and where it is unsure it
// refuses too: a variable that is ever given something that differs from thread to thread is taken to differ everywhere.
const SAME_FOR_ALL = new Set(['workgroup_id', 'num_workgroups']);
/** Whether a statement has one of these in it that leaves where it stands: a break of a loop within it does not. */
function leaves(node, kinds) {
  if (!node) return false;
  if (node.k === 'block') return node.all.some((one) => leaves(one, kinds));
  if (node.k === 'if') return leaves(node.yes, kinds) || leaves(node.no, kinds);
  if (node.k === 'loop') return leaves(node.body, kinds.filter((one) => one === 'return'));
  return kinds.includes(node.k);
}
/** Goes through a function until nothing more is found to differ: gives whether what it gives back does, though what it is given does not. */
function evenly(fn) {
  if (fn.differs !== undefined) return fn.differs;
  const through = (given) => {
    const differing = new Set();
    let gives = false;
    const has = (node) => {
      if (!node) return false;
      switch (node.k) {
        case 'name': {
          const one = node.made;
          if (one.how === 'param') return one.builtin ? !SAME_FOR_ALL.has(one.builtin) : given;
          if (one.place?.mem && one.place.mem.space !== 'function') return one.place.mem.writes;
          return differing.has(one);
        }
        case 'make':
          return node.args.some(has);
        case 'call': {
          const some = node.args.map(has).some(Boolean);
          if (node.fn) return evenly(node.fn) || some;
          return node.name.startsWith('atomic') || (node.name !== 'arrayLength' && some);
        }
        case 'member':
        case 'unary':
        case 'address':
          return has(node.of);
        case 'index':
          return [has(node.of), has(node.at)].some(Boolean);
        case 'binary':
        case 'choice':
          return [has(node.left), has(node.right)].some(Boolean);
      }
      return false;
    };
    const base = (node) => (node.k === 'name' ? node.made : base(node.of));
    const waits = (node, apart) => {
      if (!node || typeof node !== 'object') return;
      if (node.k === 'call' && apart && (node.name === 'workgroupBarrier' && !node.fn ? true : node.fn?.waits)) throw new Refused(node.line, 'not every thread of a group is sure to come to this barrier, and those that do would wait for ever');
      // What stands to the right of && and || is not done by every thread.
      if (node.k === 'choice') return void (waits(node.left, apart), waits(node.right, true));
      for (const one of ['of', 'at', 'left', 'right']) waits(node[one], apart);
      node.args?.forEach((one) => waits(one, apart));
    };
    /** Goes through a statement that not every thread may come to (`apart`), and says whether that holds for what follows it. */
    const walk = (node, apart) => {
      if (!node) return apart;
      const add = (one) => void differing.add(one);
      switch (node.k) {
        case 'block':
          return node.all.reduce((so, one) => walk(one, so), apart);
        case 'declare':
          waits(node.value, apart);
          if (has(node.value)) add(node.made);
          return apart;
        case 'assign':
          waits(node.value, apart);
          waits(node.to, apart);
          if (has(node.value) || has(node.to) || apart) add(base(node.to));
          return apart;
        case 'do':
          waits(node.call, apart);
          return apart;
        case 'return':
          waits(node.value, apart);
          if (apart || has(node.value)) gives = true;
          return apart;
        case 'if': {
          waits(node.test, apart);
          const within = apart || has(node.test);
          walk(node.yes, within);
          walk(node.no, within);
          return apart || (within && leaves(node, ['return', 'break', 'continue']));
        }
        case 'loop': {
          walk(node.begin, apart);
          const within = apart || has(node.test) || differing.has(node);
          waits(node.test, within);
          const after = walk(node.body, within);
          walk(node.after, after);
          if (after) add(node);
          return apart || (after && leaves(node.body, ['return']));
        }
      }
      return apart;
    };
    for (let had = -1; had !== differing.size; ) {
      had = differing.size;
      walk(fn.body, false);
    }
    return gives;
  };
  fn.differs = through(false);
  // One that waits is held to it whatever it is given.
  if (fn.waits && !fn.marks.compute) through(true);
  return fn.differs;
}

// ---- Running it ----------------------------------------------------------------------------------------------------------------------------
/** Reads a program and makes it ready to run, or says what is refused. */
export function programOf(code) {
  const plan = planOf(code);
  const { entries, make } = compile(treeOf(code), plan);
  for (const { entry, groups } of plan.runs) if (!entries.has(entry)) throw new Refused(0, `there is no entry point called ${entry}`);
    else if (groups.some((one) => one > LIMITS.groups)) throw new Refused(0, `run ${entry} ${groups.join(' ')}: a card starts at most ${LIMITS.groups} groups on a side`);
  /** What it prints, its threads first to last, or last to first; and the first line that went past the end of a list, or 0. */
  return (turned) => {
    const held = new Map(plan.buffers.map((one) => [one.name, new KINDS[one.of](plan.fills.get(one.name) ?? [0])]));
    let past = 0;
    const run = make(
      HELP,
      held,
      (which, n, line) => ((past ||= line), turned ? n - 1 : -1e9),
      (line) => {
        throw new Refused(line, `this loop goes round more than ${ROUNDS} times, so it is taken to have no end`);
      },
      () => {
        throw new Refused(0, 'Some threads of a group wait at a barrier that others never come to.');
      },
    );
    const out = [];
    const show = (one) => out.push(shown(one, [...held.get(one.name)]));
    let at = 0;
    for (const { entry, groups, times } of plan.runs)
      for (let k = 0; k < times; k += 1, at += 1) {
        if (held.has('round')) held.get('round')[0] = at;
        run[entry](...groups, turned, k ? () => {} : (weight) => {
          if (weight * times > MOST) throw new Beyond(0, `some ${Math.round((weight * times) / 1e9)} thousand million rounds are for a card, and too much for a processor`);
        });
        for (const one of plan.shows) if (one.every && (k + 1) % one.every === 0) show(one);
      }
    for (const one of plan.shows) if (!one.every) show(one);
    return { output: out.join('\n'), past };
  };
}

/** Runs a program from its words, and says what came of it as the check of the courses has it of any program (src/program.ts, `Came`): what
 *  came with its threads first to last, and as `other` what came last to first. Where it could not be run here, though a card may well run
 *  it, `beyond` says why. */
export function run(code) {
  const came = { stage: 'run', output: '', errors: '', exit: 0, ms: 0, stopped: null };
  const began = performance.now();
  const ended = (more) => ({ ...came, ms: performance.now() - began, ...more });
  const badly = (error, stage) => {
    // What is wrong in this reader is not the program's fault, and is thrown on. What planOf refuses is a plain sentence.
    if (error instanceof Beyond) return ended({ stage, exit: 1, errors: error.message, beyond: error.message.replace('error: ', '') });
    if (error instanceof Refused || error instanceof Said) return ended({ stage, exit: 1, errors: error instanceof Refused ? error.message : `error: ${error.message}` });
    throw error;
  };
  let ways;
  try {
    ways = programOf(code);
  } catch (error) {
    return badly(error, 'build');
  }
  const [first, other] = [false, true].map((turned) => {
    try {
      return ended(ways(turned));
    } catch (error) {
      return badly(error, 'run');
    }
  });
  return { ...first, ...(first.beyond ? {} : { other }), ms: performance.now() - began };
}

/** What is said of a program that was run both ways, by what judges one: it is right only where both are. One that is right in one way alone
 *  leans on what no card promises, and that is said, with the line that went past the end of a list where one did. */
export function eitherWay(judge, came) {
  const said = judge(came);
  if (!came.other) return said;
  const turned = judge(came.other);
  if (said.right === turned.right) return said;
  const [right, wrong] = said.right ? ['first to last', 'last to first'] : ['last to first', 'first to last'];
  const past = came.past || came.other.past;
  return {
    right: false,
    leans: true,
    says: `It is right with its threads run ${right}, and not ${wrong}, so it leans on ${past ? `what lies past the end of a list (line ${past}), or on ` : ''}an order no card promises. Is a barrier missing, or do two threads write to one place? ${(said.right ? turned : said).says}`,
  };
}

/** The same as `run` in a thread of its own, which is ended after so many seconds. */
export const runApart = (code, { seconds = 10 } = {}) =>
  new Promise((done, failed) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { wgsl: code } });
    const late = setTimeout(() => {
      worker.terminate();
      done({ stage: 'run', output: '', errors: '', exit: null, ms: seconds * 1000, stopped: `It ran longer than ${seconds} seconds.` });
    }, seconds * 1000);
    worker.once('message', (came) => (clearTimeout(late), done(came)));
    worker.once('error', (error) => (clearTimeout(late), failed(error)));
  });
if (workerData?.wgsl !== undefined) parentPort.postMessage(run(workerData.wgsl));
