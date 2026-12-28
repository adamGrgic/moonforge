// What a translated program runs on: memory, C's own numbers, printf, std::vector, and a card that is stood in for.
//
// `machine` is written into the text of every program (translator.ts takes its source as it stands), so it uses nothing that is outside of
// it but JavaScript itself, TextEncoder, TextDecoder and `performance`. An import or a helper beside it would be missing where it runs.
//
// A pointer is one number: which allocation it was made from, times 2^32, and the place in memory. So a read or a write is held to the very
// allocation its pointer came from, and one that leaves it is caught even where another begins right there. What is given back is shut.
// Only every sixteenth number is an allocation's (GAP). An index of 32 bits on what is 8 bytes or less leads less than 16 numbers away, and so
// to a number that is nobody's, with nothing more to look at. What could lead further is looked at as it is worked out (NEAR and STEP).

export type Print = (text: string) => void;
/** What came of a program: what it ended with, and in words why, where it did not come to its end. */
export interface Ended { exit: number; errors: string }

/** What a translated program calls the machine's own by: all that `given` below holds. */
export const NAMES = [
  'I8', 'U8', 'I16', 'U16', 'I32', 'U32', 'F32', 'F64', 'H1', 'H2', 'H4', 'H8', 'D1', 'D2', 'D4', 'D8', 'L', 'UL', 'LL', 'LU', 'SL', 'DIV', 'REM', 'LDIV', 'LREM', 'BY', 'FI', 'FL',
  'MAX', 'MIN', 'FMAX', 'FMIN', 'APART', 'NEAR', 'STEP', 'own', 'back', 'ZERO', 'COPY', 'READ', 'PRINT', 'WORDS', 'VEC', 'LIKE', 'KEEP', 'RESIZE', 'PUSH', 'POP', 'PUT', 'SWAP', 'AT', 'SAME', 'SORT', 'LAUNCH', 'HANDED',
  'now', 'clock', 'calls', 'ends', 'stop', 'fround', 'imul', 'sqrt', 'abs', 'floor', 'ceil', 'DOWN', 'FROM', 'HOSTS', 'CARDS', 'refused',
];

type Thread = { x: number; y: number; z: number; bx: number; by: number; bz: number; i: number; s: number[]; o: Held[]; b: Block };
type Block = { slot: number; all: (Generator<number, void> | null)[]; waits: Uint8Array; shuffling: Uint8Array; slots: number[]; taken: number[]; waiting: number; barred: number; over: number; at: number };
type Kernel = (thread: Thread, ...given: unknown[]) => Generator<number, void>;
type Vector = { at: number; n: number; cap: number };
type Held = number | Vector;
type Piece = { all: string; flags: string; width: number; dot: number; as: string; long: boolean };

export function machine(print: Print, chance: number) {
  // Taken once by name: where a program runs in a room of Node's, each asking for `Math` is slow, and a kernel asks in every step.
  const { fround, imul, sqrt, abs, floor, ceil } = Math;
  /** The program ends here, with what is said for it; `calm` where it asked to. */
  class Stop extends Error {
    exit: number;
    calm: boolean;
    constructor(exit: number, says: string, calm = false) {
      super(says);
      this.exit = exit;
      this.calm = calm;
    }
  }
  const stop = (exit: number, says: string): never => { throw new Stop(exit, says); };
  /** What a compiler would take and this does not know. It never reads as a mistake of the learner's. */
  const notYet = (what: string): never => stop(1, `This part of C++ is not run in the page yet: ${what}.`);

  // ---- Memory: the host's 64 MB, and the card's 64 MB after them -------------------------------------------------------------------------
  const MB = 1 << 20, ROOM = 128 * MB, IDS = 1 << 21, GAP = 16, UP = 4294967296, DOWN = 1 / UP;
  const HOST = 1, CARD = 2, BOTH = 3, GONE = 4;
  const bytes = new ArrayBuffer(ROOM);
  const I8 = new Int8Array(bytes), U8 = new Uint8Array(bytes), I16 = new Int16Array(bytes), U16 = new Uint16Array(bytes);
  const I32 = new Int32Array(bytes), U32 = new Uint32Array(bytes), F32 = new Float32Array(bytes), F64 = new Float64Array(bytes);
  // Of each allocation: where it begins, and where it ends for the host and for a kernel. One that is shut to a side ends at 0 for it.
  const FROM = new Uint32Array(IDS), HOSTS = new Uint32Array(IDS), CARDS = new Uint32Array(IDS);
  const SIZE = new Uint32Array(IDS), WHOLE = new Uint32Array(IDS), KIND = new Uint8Array(IDS);
  const old = new Uint32Array(IDS);
  let [fresh, oldest, olds] = [GAP, 0, 0];
  const next = [64, 64 * MB], end = [64 * MB, ROOM];
  const spared: Map<number, number[]>[] = [new Map(), new Map()];
  const idOf = (p: number) => (p * DOWN) | 0;
  /** An allocation of its own, holding anything at all, as memory does that nobody has written. 0 where there is no room. */
  const allot = (size: number, kind: number): number => {
    const part = kind === CARD ? 1 : 0, whole = Math.max(64, Math.ceil(size / 64) * 64);
    let at = spared[part]!.get(whole)?.pop();
    if (at === undefined) {
      at = next[part]!;
      if (!(at + whole <= end[part]!)) return 0;
      next[part] = at + whole;
    }
    // A number that was given back rests a while before it is used again, so that a pointer kept too long is seen to be one.
    let id = fresh;
    if (olds > 4096 || fresh === IDS - GAP) {
      if (!olds) notYet('more than 131,000 pieces of memory at once');
      id = old[oldest]!;
      oldest = (oldest + 1) % IDS;
      olds--;
    } else fresh += GAP;
    FROM[id] = at;
    SIZE[id] = size;
    WHOLE[id] = whole;
    KIND[id] = kind;
    HOSTS[id] = kind === CARD ? 0 : at + size;
    CARDS[id] = kind === HOST ? 0 : at + size;
    U8.fill(0xa5, at, at + size);
    return id * UP + at;
  };
  const room = (size: number, kind = HOST): number => allot(size, kind) || stop(1, 'The page has no more memory for this program.');
  const release = (p: number): boolean => {
    const at = p >>> 0, id = idOf(p), kind = KIND[id];
    if (!kind || kind === GONE || FROM[id] !== at) return false;
    HOSTS[id] = CARDS[id] = 0;
    KIND[id] = GONE;
    const part = spared[kind === CARD ? 1 : 0]!, whole = WHOLE[id]!;
    part.has(whole) ? part.get(whole)!.push(at) : part.set(whole, [at]);
    old[(oldest + olds++) % IDS] = id;
    return true;
  };
  const refused = (p: number, size: number, card: boolean): never => {
    const at = p >>> 0, id = idOf(p), kind = KIND[id];
    if (id % GAP) return stop(139, 'Something reached far past its memory, by billions of bytes.');
    if (!id || !kind) return stop(139, 'Something followed a pointer that points at nothing.');
    if (kind === GONE) return stop(139, 'Something used memory after it was given back.');
    if (!card && kind === CARD) return stop(139, 'The host touched memory of the card. Copy it with cudaMemcpy first.');
    if (card && kind === HOST) return stop(139, 'A kernel touched memory of the host. Copy it to the card with cudaMemcpy first.');
    if (at < FROM[id]! || at + size > FROM[id]! + SIZE[id]!) return stop(139, `Something reached past its memory. That piece has ${SIZE[id]} bytes, and this was ${size} at byte ${at - FROM[id]!}.`);
    return notYet(`a number of ${size} bytes at an address that is no multiple of ${size}`);
  };
  // One for each side and each size, each written out, so that the engine can put them in line. A comparison with what is not there is false.
  const H1 = (p: number) => { const a = p >>> 0, i = (p * DOWN) | 0; return a >= FROM[i]! && a < HOSTS[i]! ? a : refused(p, 1, false); };
  const H2 = (p: number) => { const a = p >>> 0, i = (p * DOWN) | 0; return a >= FROM[i]! && a + 2 <= HOSTS[i]! && !(a & 1) ? a >>> 1 : refused(p, 2, false); };
  const H4 = (p: number) => { const a = p >>> 0, i = (p * DOWN) | 0; return a >= FROM[i]! && a + 4 <= HOSTS[i]! && !(a & 3) ? a >>> 2 : refused(p, 4, false); };
  const H8 = (p: number) => { const a = p >>> 0, i = (p * DOWN) | 0; return a >= FROM[i]! && a + 8 <= HOSTS[i]! && !(a & 7) ? a >>> 3 : refused(p, 8, false); };
  const D1 = (p: number) => { const a = p >>> 0, i = (p * DOWN) | 0; return a >= FROM[i]! && a < CARDS[i]! ? a : refused(p, 1, true); };
  const D2 = (p: number) => { const a = p >>> 0, i = (p * DOWN) | 0; return a >= FROM[i]! && a + 2 <= CARDS[i]! && !(a & 1) ? a >>> 1 : refused(p, 2, true); };
  const D4 = (p: number) => { const a = p >>> 0, i = (p * DOWN) | 0; return a >= FROM[i]! && a + 4 <= CARDS[i]! && !(a & 3) ? a >>> 2 : refused(p, 4, true); };
  const D8 = (p: number) => { const a = p >>> 0, i = (p * DOWN) | 0; return a >= FROM[i]! && a + 8 <= CARDS[i]! && !(a & 7) ? a >>> 3 : refused(p, 8, true); };
  /** Where a piece of `size` bytes begins, once it is seen to lie whole in one allocation, whichever side's it is. */
  const piece = (p: number, size: number): number => {
    const at = p >>> 0, id = idOf(p), kind = KIND[id];
    return kind && kind !== GONE && at >= FROM[id]! && at + size <= FROM[id]! + SIZE[id]! ? at : refused(p, size, kind === CARD);
  };
  /** How many of `size` bytes lie between two addresses. Of two pieces of memory C++ does not say, and it would lead from the one into the other. */
  const APART = (p: number, from: number, size: number): number => (idOf(p) === idOf(from) ? Math.trunc((p - from) / size) + 0 : stop(1, 'One address was taken from another, and the two lie in different pieces of memory. C++ does not say what comes of that.'));
  const lost = (): never => stop(139, 'An address was led far out of its memory, by billions of bytes.');
  /** An address that is kept or handed on, once it is seen to be still of an allocation, so that no two ways add up to another one. */
  const NEAR = (p: number): number => (idOf(p) % GAP ? lost() : p);
  /** An address moved by any number of bytes at all. */
  const STEP = (p: number, by: number): number => (idOf(p + by) !== idOf(p) ? lost() : NEAR(p + by));
  /** What a block of the program holds of its own, given back as it ends. */
  const own = (held: Held[], size: number, card: boolean): number => { const p = room(size, card ? CARD : HOST); held.push(p); return p; };
  const back = (held: Held[], to: number): void => { while (held.length > to) { const one = held.pop()!; release(typeof one === 'number' ? one : one.at); } };
  const ZERO = (p: number, size: number, card: boolean): void => { const at = piece(p, size); if (card !== (KIND[idOf(p)] === CARD)) refused(p, size, card); U8.fill(0, at, at + size); };
  const COPY = (to: number, from: number, size: number): void => { const at = piece(to, size), was = piece(from, size); U8.copyWithin(at, was, was + size); };

  // ---- Numbers ---------------------------------------------------------------------------------------------------------------------------
  // Whole numbers of 64 bits are kept as JavaScript's own numbers, which are exact to 2^53. Past that the program stops and says so.
  const MOST = Number.MAX_SAFE_INTEGER;
  const past = (): never => notYet('a whole number of 64 bits that is past 2^53, or an unsigned one below 0');
  const L = (x: number) => (x <= MOST && x >= -MOST ? x + 0 : past());
  const UL = (x: number) => (x <= MOST && x >= 0 ? x + 0 : past());
  const LL = (at: number) => L(I32[at * 2 + 1]! * UP + U32[at * 2]!);
  const LU = (at: number) => UL(U32[at * 2 + 1]! * UP + U32[at * 2]!);
  const SL = (at: number, x: number) => ((U32[at * 2] = x), (I32[at * 2 + 1] = floor(x / UP)), x);
  const none = (): never => stop(136, 'A whole number was divided by zero, or gave one too large to hold.');
  const DIV = (a: number, b: number) => (b === 0 || (b === -1 && a === -2147483648) ? none() : (a / b) | 0);
  const REM = (a: number, b: number) => (b === 0 || (b === -1 && a === -2147483648) ? none() : (a % b) | 0);
  const LDIV = (a: number, b: number) => (b === 0 ? none() : (a - (a % b)) / b + 0);
  const LREM = (a: number, b: number) => (b === 0 ? none() : (a % b) + 0);
  /** How far a number of 32 bits is shifted: C++ says nothing of a shift by less than 0 or more than 31. */
  const BY = (n: number) => (n >= 0 && n < 32 ? n : stop(1, `A number of 32 bits was shifted by ${n}. C++ does not say what comes of that.`));
  // A real number that no int holds becomes the least one, as the processor's own instruction gives it.
  const FI = (x: number) => (x > -2147483649 && x < 2147483648 ? x | 0 : -2147483648);
  const FL = (x: number) => (Number.isNaN(x) ? past() : L(Math.trunc(x)));
  // As std::max and std::min have it, and as fmaxf and fminf do, which leave out what is no number.
  const MAX = (a: number, b: number) => (a < b ? b : a), MIN = (a: number, b: number) => (b < a ? b : a);
  const FMAX = (a: number, b: number) => (a !== a ? b : b !== b ? a : a > b ? a : b), FMIN = (a: number, b: number) => (a !== a ? b : b !== b ? a : a < b ? a : b);

  // ---- printf ----------------------------------------------------------------------------------------------------------------------------
  /** A real number as a whole one of so many places, from its exact value, and to the even digit where it lies just between two.
   *  JavaScript's toFixed takes the larger there: it writes 12.5 as 13, and C as 12. */
  const scaled = (x: number, places: number): bigint => {
    const bits = new DataView(new ArrayBuffer(8));
    bits.setFloat64(0, x);
    const high = bits.getUint32(0), power = (high >>> 20) & 2047;
    let whole = (BigInt((high & 0xfffff) + (power ? 0x100000 : 0)) << 32n) + BigInt(bits.getUint32(4));
    let under = 1n;
    if (places >= 0) whole *= 10n ** BigInt(places);
    else under = 10n ** BigInt(-places);
    const by = BigInt((power || 1) - 1075);
    if (by >= 0n) whole <<= by;
    else under <<= -by;
    const [most, rest] = [whole / under, (whole % under) * 2n];
    return rest > under || (rest === under && most & 1n) ? most + 1n : most;
  };
  const sign = (x: number) => (x < 0 || Object.is(x, -0) ? '-' : '');
  const fixed = (x: number, places: number): string => {
    const digits = scaled(x, places).toString().padStart(places + 1, '0');
    return sign(x) + (places ? `${digits.slice(0, -places)}.${digits.slice(-places)}` : digits);
  };
  /** The digits of a number, `many` of them, and the power of ten of the first. */
  const digitsOf = (x: number, many: number): [string, number] => {
    if (x === 0) return ['0'.repeat(many), 0];
    let power = Math.floor(Math.log10(Math.abs(x)));
    for (;;) {
      const digits = scaled(x, many - 1 - power).toString();
      if (digits.length === many) return [digits, power];
      // The logarithm was off by one, or the digits were rounded up to one more.
      if (digits.length > many && /^10*$/.test(digits)) return [digits.slice(0, many), power + 1];
      power += digits.length > many ? 1 : -1;
    }
  };
  const powered = ([digits, power]: [string, number], x: number, bare: boolean): string => {
    const rest = bare ? digits.slice(1).replace(/0+$/, '') : digits.slice(1);
    return `${sign(x)}${digits[0]}${rest && `.${rest}`}e${power < 0 ? '-' : '+'}${String(Math.abs(power)).padStart(2, '0')}`;
  };
  const real = (x: number, as: string, dot: number): string => {
    if (!Number.isFinite(x)) return Number.isNaN(x) ? 'nan' : x > 0 ? 'inf' : '-inf';
    if (as === 'f') return fixed(x, dot);
    if (as === 'e') return powered(digitsOf(x, dot + 1), x, false);
    const many = dot || 1, found = digitsOf(x, many);
    if (found[1] < -4 || found[1] >= many) return powered(found, x, true);
    const said = fixed(x, many - 1 - found[1]);
    return said.includes('.') ? said.replace(/\.?0+$/, '') : said;
  };
  const READ = (p: number): string => {
    let to = p;
    while (KIND[idOf(p)] === CARD ? U8[D1(to)] : U8[H1(to)]) to++;
    return new TextDecoder().decode(U8.slice(p >>> 0, to >>> 0));
  };
  const formats = new Map<string, (string | Piece)[]>();
  const piecesOf = (how: string): (string | Piece)[] => {
    const all: (string | Piece)[] = [];
    let from = 0;
    for (const [whole, flags, width, dot, long, as] of how.matchAll(/%([-+ 0#]*)(\d*)(?:\.(\d*))?(hh|h|ll|l|z)?(.?)/gs)) {
      const at = how.indexOf(whole, from);
      if (at > from) all.push(how.slice(from, at));
      from = at + whole.length;
      if (whole === '%%') all.push('%');
      else if (!as || !'diucsfFeEgGxX'.includes(as) || flags!.includes('#') || /[FEG]/.test(as) || long?.startsWith('h')) notYet(`printf's ${whole}`);
      else all.push({ all: whole, flags: flags!, width: Number(width), dot: dot === undefined ? -1 : Number(dot), as, long: !!long });
    }
    if (from < how.length) all.push(how.slice(from));
    return all;
  };
  /** printf. `kinds` says what each thing given is: i or u (32 bits), l (64), f, or p for words. */
  const PRINT = (line: number, how: string, kinds: string, ...given: number[]): number => {
    let pieces = formats.get(how);
    if (!pieces) formats.set(how, (pieces = piecesOf(how)));
    let [at, text] = [0, ''];
    for (const one of pieces) {
      if (typeof one === 'string') { text += one; continue; }
      const kind = kinds[at], x = given[at++]!, { as, flags, width, dot } = one;
      const wants = 'feg'.includes(as) ? 'f' : as === 's' ? 'p' : one.long ? 'l' : 'iul';
      if (!kind || !wants.includes(kind)) stop(1, `line ${line}: printf was asked for ${one.all}, and ${kind ? 'what it was given there is of another kind' : 'nothing was given for it'}. A compiler warns of this, and what is printed then may be anything.`);
      let said = wants === 'f' ? real(x, as, dot < 0 ? 6 : dot) : as === 's' ? READ(x) : as === 'c' ? String.fromCharCode(x & 255) : one.long ? String('ux'.includes(as.toLowerCase()) && x < 0 ? past() : x) : String('uxX'.includes(as) ? x >>> 0 : x | 0);
      if ('xX'.includes(as)) said = as === 'x' ? Number(said).toString(16) : Number(said).toString(16).toUpperCase();
      if (as === 's' && (width || dot >= 0) && /[^\0-\x7f]/.test(said)) notYet('printf with a width for words that are not all plain letters');
      if (as === 's' && dot >= 0) said = said.slice(0, dot);
      else if ('diuxX'.includes(as) && dot >= 0) said = dot === 0 && x === 0 ? '' : said.replace(/[\da-fA-F]+/, (digits) => digits.padStart(dot, '0'));
      if ('difeg'.includes(as) && !said.startsWith('-')) said = (flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '') + said;
      if (flags.includes('-')) said = said.padEnd(width);
      else if (flags.includes('0') && !'cs'.includes(as) && /\d$|[a-fA-F]$/.test(said) && !/inf$/.test(said) && ('feg'.includes(as) || dot < 0)) {
        const before = /^[-+ ]?/.exec(said)![0];
        said = before + said.slice(before.length).padStart(width - before.length, '0');
      } else said = said.padStart(width);
      text += said;
    }
    print(text);
    return new TextEncoder().encode(text).length;
  };
  const spoken = new Map<string, number>();
  /** The address of words of the program, which both sides may read. */
  const WORDS = (text: string): number => {
    const had = spoken.get(text);
    if (had) return had;
    const letters = new TextEncoder().encode(`${text}\0`), p = room(letters.length, BOTH);
    U8.set(letters, p >>> 0);
    spoken.set(text, p);
    return p;
  };

  // ---- std::vector -----------------------------------------------------------------------------------------------------------------------
  type Write = (p: number, value: any) => void;
  /** How much of its room a vector's numbers take: what is past them is shut, though the room is there. */
  const reaches = (v: Vector, size: number): void => { const id = idOf(v.at); SIZE[id] = v.n * size; HOSTS[id] = FROM[id]! + v.n * size; };
  const filled = (v: Vector, from: number, size: number, value: unknown, write?: Write): void => {
    if (!write) ZERO(v.at + from * size, (v.n - from) * size, false);
    else for (let p = v.at + from * size, last = v.at + v.n * size; p < last; p += size) write(p, value);
  };
  const VEC = (n: number, size: number, value?: unknown, write?: Write): Vector => {
    const v = { at: room(n * size), n, cap: n };
    filled(v, 0, size, value, write);
    return v;
  };
  const LIKE = (v: Vector, size: number): Vector => { const one = { at: room(v.n * size), n: v.n, cap: v.n }; COPY(one.at, v.at, v.n * size); return one; };
  const KEEP = (held: Held[], v: Vector): Vector => { held.push(v); return v; };
  const ROOMIER = (v: Vector, cap: number, size: number): void => {
    const at = room(cap * size);
    COPY(at, v.at, v.n * size);
    release(v.at);
    v.at = at;
    v.cap = cap;
  };
  const RESIZE = (v: Vector, n: number, size: number, value?: unknown, write?: Write): void => {
    const was = v.n;
    if (n > v.cap) ROOMIER(v, Math.max(n, v.cap * 2), size);
    v.n = n;
    reaches(v, size);
    if (n > was) filled(v, was, size, value, write);
  };
  /** Makes one place more, and gives where it is. */
  const PUSH = (v: Vector, size: number): number => {
    if (v.n === v.cap) ROOMIER(v, Math.max(1, v.cap * 2), size);
    v.n++;
    reaches(v, size);
    return v.at + (v.n - 1) * size;
  };
  const POP = (v: Vector, size: number): void => { if (!v.n) stop(139, 'pop_back was asked of a vector with nothing in it.'); v.n--; reaches(v, size); };
  const PUT = (v: Vector, from: Vector, size: number): Vector => {
    if (v === from) return v;
    if (from.n > v.cap) { v.n = 0; ROOMIER(v, from.n, size); }
    v.n = from.n;
    reaches(v, size);
    COPY(v.at, from.at, v.n * size);
    return v;
  };
  const SWAP = (v: Vector, w: Vector): void => { [v.at, w.at, v.n, w.n, v.cap, w.cap] = [w.at, v.at, w.n, v.n, w.cap, v.cap]; };
  const AT = (v: Vector, n: number, size: number): number => (n < v.n ? v.at + n * size : stop(134, `at(${n}) was asked of a vector that holds ${v.n}.`));
  const SAME = (v: Vector, w: Vector, size: number, read: (p: number) => number): boolean => {
    if (v.n !== w.n) return false;
    for (let i = 0; i < v.n; i++) if (read(v.at + i * size) !== read(w.at + i * size)) return false;
    return true;
  };
  const SORT = (p: number, to: number, size: number, read: (p: number) => number, write: Write, before?: (a: number, b: number) => number): void => {
    if (idOf(p) !== idOf(to) || to < p) stop(139, 'std::sort was given two ends that are not of one row, or the wrong way round.');
    const all: number[] = [];
    for (let at = p; at < to; at += size) all.push(read(at));
    const less = before ?? ((a: number, b: number) => (a < b ? 1 : 0));
    all.sort((a, b) => (less(a, b) ? -1 : less(b, a) ? 1 : 0)).forEach((one, i) => write(p + i * size, one));
  };

  // ---- The card --------------------------------------------------------------------------------------------------------------------------
  // Chance, so that no two runs of a race need be alike, as on a card. A test gives its own.
  let drawing = chance >>> 0 || 1;
  const drawn = (under: number): number => {
    drawing ^= drawing << 13;
    drawing ^= drawing >>> 17;
    drawing ^= drawing << 5;
    return (((drawing >>> 0) * under) / UP) | 0;
  };
  /** What the running launch is, how many more writes until a thread pauses, how many atomic adds and maxes were really done, and how many
   *  launches were given one address twice. */
  const now = { left: 0, adds: 0, maxes: 0, twice: 0, size: [1, 1, 1], grid: [1, 1, 1] };
  let last = 0;
  const STUCK = 'Some threads of a block wait at a barrier that others never come to. On a card this hangs, or worse.';

  // A kernel is started once for each thread, as a function that can pause. It gives 1 where it pauses before a write that others can see,
  // 2 where it waits at a barrier, and 3 where it waits for its warp to hand numbers on. Eight blocks are under way at once. Which goes on
  // after a pause is chance: so whatever two threads can do to each other by coming between each other's reading and writing is done here
  // too, and nothing here knows which program it runs.
  const LAUNCH = (kernel: Kernel, shared: number[], grid: number[], size: number[], ...given: unknown[]): void => {
    const [across, deep] = [size[0]!, size[1]!], [wide, high] = [grid[0]!, grid[1]!];
    const threads = across * deep * size[2]!, blocks = wide * high * grid[2]!;
    if (!(threads > 0 && threads <= 1024 && blocks > 0)) return void (last = 9);
    now.size = [...size];
    now.grid = [...grid];
    // An address is a number larger than any of 32 bits.
    if (given.some((one, n) => typeof one === 'number' && one >= UP && given.indexOf(one) < n)) now.twice++;
    const many = Math.min(8, blocks);
    // What a block finds on its table is what the one before it there left behind, or anything at all.
    const tables = Array.from({ length: many }, () => shared.map((one) => room(one, CARD)));
    // The first pauses come close together, so that a short kernel has them too, and later ones further apart.
    let [pauses, begun] = [0, 0];
    const slice = () => void (now.left = drawn(Math.min(128, 2 + pauses++)));
    slice();
    const open = (slot: number): Block => {
      const n = begun++, bx = n % wide, by = ((n / wide) | 0) % high, bz = (n / wide / high) | 0;
      const block: Block = { slot, all: [], waits: new Uint8Array(threads), shuffling: new Uint8Array(32), slots: [], taken: [], waiting: 0, barred: 0, over: 0, at: 0 };
      for (let i = 0; i < threads; i++) block.all.push(kernel({ x: i % across, y: ((i / across) | 0) % deep, z: (i / across / deep) | 0, bx, by, bz, i, s: tables[slot]!, o: [], b: block }, ...given));
      return block;
    };
    const waits = (block: Block, i: number, why: number): void => {
      block.waits[i] = why;
      block.waiting++;
      if (why === 2) return void block.barred++;
      const warp = i >>> 5, first = warp * 32, size = Math.min(32, threads - first);
      if (++block.shuffling[warp]! < size) return;
      // The whole warp is here: what each put down is taken up, so that the next round cannot be put over it.
      for (let at = first; at < first + size; at++) (block.taken[at] = block.slots[at]!), (block.waits[at] = 0);
      block.shuffling[warp] = 0;
      block.waiting -= size;
    };
    const live = Array.from({ length: many }, (_, slot) => open(slot));
    while (live.length) {
      const which = drawn(live.length), block = live[which]!;
      for (;;) {
        if (block.over === threads) {
          if (begun < blocks) live[which] = open(block.slot);
          else live.splice(which, 1);
          break;
        }
        if (block.waiting + block.over === threads) {
          if (block.barred < block.waiting) stop(1, 'Some threads wait to be handed a number, by a shuffle that others of their thirty-two never come to. On a card, what they are given then is anything.');
          if (block.over) stop(1, STUCK);
          block.waits.fill(0);
          block.waiting = block.barred = block.at = 0;
        }
        const i = block.at;
        block.at = i + 1 === threads ? 0 : i + 1;
        const thread = block.all[i];
        if (!thread || block.waits[i]) continue;
        const { value, done } = thread.next();
        if (done) (block.all[i] = null), block.over++;
        else if (value !== 1) waits(block, i, value);
        else {
          slice();
          break;
        }
      }
    }
    for (const table of tables) table.forEach(release);
  };
  /** What the thread `by` places on in the warp put down, or one's own where there is none. */
  const HANDED = (T: Thread, by: number): number => {
    const lane = (T.i & 31) + by, there = (T.i & ~31) + lane;
    return T.b.taken[lane >= 0 && lane < 32 && there < T.b.all.length ? there : T.i]!;
  };

  const says = (error: number): number => (error ? (last = error) : 0);
  const isCard = (p: number): boolean => KIND[idOf(p)] === CARD;
  const times: number[] = [];
  const clock = (): number => performance.now();
  const calls = {
    puts: (p: number) => (print(`${READ(p)}\n`), 1),
    putchar: (one: number) => ((one & 255) > 127 ? notYet('putchar of a part of a letter that takes more than one') : (print(String.fromCharCode(one & 127)), one & 127)),
    malloc: (size: number) => allot(size, HOST),
    calloc: (n: number, size: number) => { const p = allot(n * size, HOST); if (p) ZERO(p, n * size, false); return p; },
    free: (p: number) => { if (p && (isCard(p) || !release(p))) stop(134, 'free was given an address that malloc did not give, or gave and has back already.'); },
    exit: (code: number) => { throw new Stop(code & 255, '', true); },
    cudaMalloc: (to: number, size: number) => { const at = H8(to), p = allot(size, CARD); if (!p) return says(2); F64[at] = p; return 0; },
    cudaFree: (p: number) => (!p || (isCard(p) && release(p)) ? 0 : says(1)),
    cudaMemcpy: (to: number, from: number, size: number, way: number) => {
      if (way < 0 || way > 4 || (way < 4 && (isCard(to) !== (way === 1 || way === 3) || isCard(from) !== way > 1))) return says(1);
      COPY(to, from, size);
      return 0;
    },
    cudaMemset: (p: number, value: number, size: number) => { if (!isCard(p)) return says(1); const at = piece(p, size); U8.fill(value, at, at + size); return 0; },
    cudaDeviceSynchronize: () => 0,
    cudaGetLastError: () => { const one = last; last = 0; return one; },
    cudaPeekAtLastError: () => last,
    cudaGetErrorString: (one: number) => WORDS(one === 0 ? 'no error' : one === 1 ? 'invalid argument' : one === 2 ? 'out of memory' : one === 9 ? 'invalid configuration argument' : 'unrecognized error code'),
    cudaGetDeviceCount: (p: number) => ((I32[H4(p)] = 1), 0),
    cudaSetDevice: (one: number) => says(one === 0 ? 0 : 1),
    // As its struct lies in memory (translator.ts): a name of 256 letters, the memory there is, the threads of a block and of a warp, and blocks at once.
    cudaGetDeviceProperties: (p: number, one: number) => {
      if (one !== 0) return says(1);
      ZERO(p, 280, false);
      COPY(p, WORDS('the processor, standing in'), 26);
      SL(H8(p + 256), end[1]! - 64 * MB);
      [I32[H4(p + 264)], I32[H4(p + 268)], I32[H4(p + 272)]] = [1024, 32, 8];
      return 0;
    },
    cudaEventCreate: (p: number) => ((F64[H8(p)] = times.push(NaN)), 0),
    cudaEventDestroy: (one: number) => says(times.length >= one && one >= 1 ? 0 : 1),
    cudaEventRecord: (one: number) => { if (!(one >= 1 && one <= times.length)) return says(1); times[one - 1] = clock(); return 0; },
    cudaEventSynchronize: (one: number) => says(one >= 1 && one <= times.length ? 0 : 1),
    cudaEventElapsedTime: (p: number, a: number, b: number) => {
      const ms = times[b - 1]! - times[a - 1]!;
      if (!(ms === ms)) return says(1);
      F32[H4(p)] = ms;
      return 0;
    },
  };

  const ends: (() => void)[] = [];
  /** Runs the program: what stands outside every function, `main`, and what is to be done as it ends. */
  const run = (begin: () => void, main: () => number): Ended => {
    try {
      let exit = 0;
      try {
        begin();
        exit = main() & 255;
      } catch (wrong) {
        if (!(wrong instanceof Stop && wrong.calm)) throw wrong;
        exit = wrong.exit;
      }
      while (ends.length) ends.pop()!();
      return { exit, errors: '' };
    } catch (wrong) {
      if (wrong instanceof Stop) return { exit: wrong.exit, errors: wrong.message };
      const why = String((wrong as Error)?.message ?? wrong);
      if (/call stack|too much recursion/i.test(why)) return { exit: 139, errors: 'Functions called each other too deep.' };
      return { exit: 1, errors: `The page broke on this program, which is the page's fault and not the program's: ${why}` };
    }
  };
  return {
    run,
    given: {
      I8, U8, I16, U16, I32, U32, F32, F64, H1, H2, H4, H8, D1, D2, D4, D8, L, UL, LL, LU, SL, DIV, REM, LDIV, LREM, BY, FI, FL, MAX, MIN, FMAX, FMIN,
      APART, NEAR, STEP, own, back, ZERO, COPY, READ, PRINT, WORDS, VEC, LIKE, KEEP, RESIZE, PUSH, POP, PUT, SWAP, AT, SAME, SORT, LAUNCH, HANDED, now, clock, calls, ends, stop,
      fround, imul, sqrt, abs, floor, ceil, DOWN, FROM, HOSTS, CARDS, refused,
    },
  };
}
