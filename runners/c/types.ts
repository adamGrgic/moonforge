// The types of C++ that the translator knows, how large they lie in memory, how they are said, and what comes of numbers of them. Pure.

/** What a variable, a place or a value is. `fixed` is const: it is not written through this name. */
export type Type = { fixed?: boolean } & (
  | { k: 'none' | 'auto' | 'moment' }
  | { k: 'whole'; size: number; signed: boolean; bool?: true }
  | { k: 'real'; size: number }
  | { k: 'at'; of: Type }
  | { k: 'row'; of: Type; n: number }
  | { k: 'list'; of: Type }
  | { k: 'made'; name: string; size: number; align: number; fields: Map<string, Field>; ends: boolean }
  | { k: 'does'; takes: Given[]; gives: Type }
  /** A time between two moments, as a number of `of`, `per` of them in a millisecond. */
  | { k: 'span'; of: Type; per: number }
);
export interface Field { at: number; type: Type }
/** What a function takes: a value, or (`ref`) another name for a variable. */
export interface Given { type: Type; ref: boolean }
export type Made = Extract<Type, { k: 'made' }>;
export type Whole = Extract<Type, { k: 'whole' }>;

const whole = (size: number, signed: boolean): Whole => ({ k: 'whole', size, signed });
export const wholeOf = whole;
export const NONE: Type = { k: 'none' }, AUTO: Type = { k: 'auto' }, MOMENT: Type = { k: 'moment' };
export const BOOL: Type = { k: 'whole', size: 1, signed: false, bool: true };
export const [CHAR, INT, UINT, LONG, ULONG] = [whole(1, true), whole(4, true), whole(4, false), whole(8, true), whole(8, false)];
export const FLOAT: Type = { k: 'real', size: 4 }, DOUBLE: Type = { k: 'real', size: 8 };
export const at = (of: Type): Type => ({ k: 'at', of });
export const fixed = (one: Type): Type => ({ ...one, fixed: true });
export const loose = (one: Type): Type => (one.fixed ? { ...one, fixed: false } : one);

export const number = (one: Type): boolean => one.k === 'whole' || one.k === 'real';
export const sizeOf = (one: Type): number => (one.k === 'row' ? one.n * sizeOf(one.of) : one.k === 'at' ? 8 : 'size' in one ? one.size : NaN);
export const alignOf = (one: Type): number => (one.k === 'row' ? alignOf(one.of) : one.k === 'made' ? one.align : sizeOf(one));
/** Whether it can be held as a row of JavaScript's own numbers, one for each field, and so need not lie in memory. */
export const light = (one: Made): boolean => !one.ends && one.fields.size > 0 && [...one.fields.values()].every(({ type }) => number(type) || type.k === 'at');

export function said(one: Type): string {
  const plain = (): string => {
    switch (one.k) {
      case 'at': return `${said(one.of)} *`;
      case 'row': return `${said(one.of)}[${one.n}]`;
      case 'whole': return one.bool ? 'bool' : `${one.signed ? '' : 'unsigned '}${{ 1: 'char', 2: 'short', 4: 'int', 8: 'long' }[one.size]}`;
      case 'real': return one.size === 4 ? 'float' : 'double';
      case 'made': return one.name;
      case 'list': return `std::vector<${said(one.of)}>`;
      case 'does': return 'a function';
      case 'moment': return 'a moment of a clock';
      case 'span': return 'a time between two moments';
      case 'auto': return 'auto';
      default: return 'void';
    }
  };
  return one.fixed ? (one.k === 'at' ? `${plain()}const` : `const ${plain()}`) : plain();
}
export const same = (a: Type, b: Type): boolean => said(loose(a)) === said(loose(b));

/** A struct whose fields lie one after the other, each where its size asks for. */
export function struct(name: string, fields: [string, Type][]): Made {
  const one: Made = { k: 'made', name, size: 0, align: 1, fields: new Map(), ends: false };
  for (const [field, type] of fields) add(one, field, type);
  return close(one);
}
export function add(one: Made, name: string, type: Type): void {
  const where = Math.ceil(one.size / alignOf(type)) * alignOf(type);
  one.fields.set(name, { at: where, type });
  one.size = where + sizeOf(type);
  one.align = Math.max(one.align, alignOf(type));
}
export function close(one: Made): Made {
  one.size = Math.max(1, Math.ceil(one.size / one.align) * one.align);
  return one;
}

/** The most a type of number holds, the least (`lowest`), and what C++ calls its `min`: of a real one the least above 0 with all its digits.
 *  Undefined for one that is past 2^53, which the page does not hold to its last digit. */
export function limitOf(which: 'max' | 'min' | 'lowest', type: Type): number | undefined {
  if (type.k === 'real') {
    if (which === 'min') return type.size === 4 ? 2 ** -126 : 2 ** -1022;
    return (which === 'max' ? 1 : -1) * (type.size === 4 ? (2 - 2 ** -23) * 2 ** 127 : Number.MAX_VALUE);
  }
  if (type.k !== 'whole') return undefined;
  if (which !== 'max' && !type.signed) return 0;
  const bits = type.bool ? 1 : type.size * 8 - (type.signed ? 1 : 0);
  return bits > 53 ? undefined : which === 'max' ? 2 ** bits - 1 : -(2 ** bits);
}
/** The limits C has names for (climits, cfloat), each with its value and its type: those of what is shorter than an int are ints. */
export const LIMITS: Readonly<Record<string, readonly [number | undefined, Type]>> = {
  CHAR_BIT: [8, INT], FLT_EPSILON: [2 ** -23, FLOAT], DBL_EPSILON: [2 ** -52, DOUBLE],
  ...Object.fromEntries(Object.entries<Type>({
    CHAR, SCHAR: CHAR, UCHAR: whole(1, false), SHRT: whole(2, true), USHRT: whole(2, false), INT, UINT, LONG, ULONG, LLONG: LONG, ULLONG: ULONG, FLT: FLOAT, DBL: DOUBLE,
  }).flatMap(([name, type]) => {
    const as = sizeOf(type) < 4 ? INT : type, most = [`${name}_MAX`, [limitOf('max', type), as]];
    // C has no name for the least of a type without a sign, which is 0.
    return type.k === 'whole' && !type.signed ? [most] : [most, [`${name}_MIN`, [limitOf('min', type), as]]];
  })),
};

/** The type two numbers are brought to before they are worked with, as C++ has it. */
export function common(a: Type, b: Type): Type {
  if (a.k === 'real' || b.k === 'real') return (a.k === 'real' && a.size === 8) || (b.k === 'real' && b.size === 8) ? DOUBLE : FLOAT;
  const [x, y] = [a, b].map((one) => (sizeOf(one) < 4 ? INT : loose(one)) as Whole) as [Whole, Whole];
  return x.size !== y.size ? (x.size > y.size ? x : y) : x.signed ? y : x;
}

/** A number that is known before the program runs, as another type has it; undefined where only the run can say. */
export function recast(x: number, to: Type): number | undefined {
  if (to.k === 'real') return to.size === 4 ? Math.fround(x) : x;
  if (to.k !== 'whole') return undefined;
  if (to.bool) return x !== 0 ? 1 : 0;
  const cut = Math.trunc(x);
  if (to.size === 8) return Number.isSafeInteger(cut) && (to.signed || cut >= 0) ? cut + 0 : undefined;
  if (!Number.isSafeInteger(cut) || (cut !== x && Math.abs(cut) > 0x7fffffff)) return undefined;
  const left = 32 - to.size * 8;
  return to.signed ? (cut << left) >> left : to.size === 4 ? cut >>> 0 : cut & (to.size === 1 ? 255 : 65535);
}
/** What comes of two known numbers of one type; undefined where only the run can say. */
export function reckoned(x: number, op: string, y: number, type: Type): number | undefined {
  if (type.k === 'real') {
    const z = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : op === '/' ? x / y : NaN;
    return type.size === 4 ? Math.fround(z) : z;
  }
  const { size, signed } = type as Whole;
  if ((op === '/' || op === '%') && (y === 0 || (y === -1 && x === -2147483648))) return undefined;
  if (size === 8) {
    const z = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : op === '/' ? Math.trunc(x / y) : op === '%' ? x % y : NaN;
    return Number.isSafeInteger(z) && (signed || z >= 0) ? z + 0 : undefined;
  }
  if ((op === '<<' || op === '>>') && !(y >= 0 && y < 32)) return undefined;
  const z = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? Math.imul(x, y) : op === '/' ? Math.trunc(x / y) : op === '%' ? x % y : op === '&' ? x & y : op === '|' ? x | y : op === '^' ? x ^ y : op === '<<' ? x << y : signed ? x >> y : x >>> y;
  return signed ? z | 0 : z >>> 0;
}
