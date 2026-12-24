// A reader of the GLSL the shader lessons are written in, for the checks here, where there is no graphics card: it reads a lesson's
// code as GLSL ES 3.00 reads it, says what a compiler would refuse (a whole number where a float is wanted, a name nobody made, a
// function used before it is written, a word GLSL keeps for itself), and works out the colour of any dot at any time. It knows the
// part of the language the lessons use: float, int, bool, vec2 to vec4 and mat2, arrays, functions, loops, and the common built-ins.
// What it does not know it refuses, so that a lesson is never said to compile here when it might not on a card.
//
// Its numbers are JavaScript's, 64 bits where a card has 32: a sum that scrambles bits (a hash from sin) gives other numbers here.

const SCALARS = new Set(['float', 'int', 'bool']);
const VECS = { vec2: 2, vec3: 3, vec4: 4 };
const TYPES = new Set(['float', 'int', 'bool', 'vec2', 'vec3', 'vec4', 'mat2', 'void']);
const KEPT = new Set(
  ('attribute varying coherent volatile restrict readonly writeonly resource atomic_uint noperspective patch sample subroutine common ' +
    'partition active asm class union enum typedef template this goto inline noinline public static extern external interface long short ' +
    'double half fixed unsigned superp input output hvec2 hvec3 hvec4 dvec2 dvec3 dvec4 fvec2 fvec3 fvec4 filter sizeof cast namespace using ' +
    'in out inout uniform buffer shared layout centroid flat smooth lowp mediump highp precision invariant discard struct while do switch ' +
    'case default break continue return if else for true false const').split(' '),
);

export class Refused extends Error {
  constructor(line, says) {
    super(`line ${line}: ${says.replace(/\ba (int|int\[)/g, 'an $1')}`);
    this.line = line;
  }
}

function tokens(code) {
  const out = [];
  let line = 1;
  const text = code.replace(/\r/g, '');
  for (let at = 0; at < text.length; ) {
    const rest = text.slice(at);
    const space = /^[ \t]+/.exec(rest);
    if (space) {
      at += space[0].length;
      continue;
    }
    if (rest[0] === '\n') {
      line += 1;
      at += 1;
      continue;
    }
    if (rest.startsWith('//')) {
      const end = rest.indexOf('\n');
      at += end < 0 ? rest.length : end;
      continue;
    }
    if (rest.startsWith('/*')) {
      const end = rest.indexOf('*/');
      if (end < 0) throw new Refused(line, 'a comment that is never closed');
      line += (rest.slice(0, end).match(/\n/g) ?? []).length;
      at += end + 2;
      continue;
    }
    if (rest[0] === '#') throw new Refused(line, 'a line for the preprocessor, which this reader does not take');
    const number = /^(?:\d+\.\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|\d+[eE][+-]?\d+|\d+)/.exec(rest);
    if (number) {
      if (/^[A-Za-z_]/.test(rest.slice(number[0].length))) throw new Refused(line, `${rest.slice(0, number[0].length + 1)} is no number`);
      out.push({ kind: 'number', text: number[0], float: /[.eE]/.test(number[0]), line });
      at += number[0].length;
      continue;
    }
    const word = /^[A-Za-z_]\w*/.exec(rest);
    if (word) {
      out.push({ kind: 'word', text: word[0], line });
      at += word[0].length;
      continue;
    }
    const sign = /^(?:\+\+|--|\+=|-=|\*=|\/=|==|!=|<=|>=|&&|\|\||\^\^|[-+*/%<>=!?:,;(){}[\].])/.exec(rest);
    if (!sign) throw new Refused(line, `${rest[0]} cannot stand here`);
    out.push({ kind: 'sign', text: sign[0], line });
    at += sign[0].length;
  }
  out.push({ kind: 'end', text: '', line });
  return out;
}

// What an expression is, once read: its type, and a function of the frame that gives its value.
const typeName = (type) => (typeof type === 'string' ? type : `${type.of}[${type.n}]`);
const same = (a, b) => typeName(a) === typeName(b);
const sizeOf = (type) => VECS[type] ?? (type === 'mat2' ? 4 : 1);
const isFloaty = (type) => type === 'float' || type in VECS;

const SWIZZLE = ['xyzw', 'rgba', 'stpq'];

/** Reads the code, and says what is refused; gives back what can work out a colour. */
export function compile(code, { given = {} } = {}) {
  const list = tokens(code);
  let at = 0;
  const peek = (ahead = 0) => list[at + ahead];
  const next = () => list[at++];
  const is = (text) => peek().text === text && peek().kind !== 'number';
  const take = (text) => {
    if (!is(text)) throw new Refused(peek().line, `${text} is missing before ${peek().text || 'the end'}`);
    return next();
  };
  const name = () => {
    const one = next();
    if (one.kind !== 'word') throw new Refused(one.line, `a name was wanted, and ${one.text || 'the end'} came`);
    if (KEPT.has(one.text) || TYPES.has(one.text) || one.text.startsWith('gl_') || one.text.includes('__')) throw new Refused(one.line, `${one.text} is a word GLSL keeps for itself`);
    return one.text;
  };

  const globals = new Map();
  const functions = new Map(); // name -> [{ params, returns, body }]
  for (const [key, value] of Object.entries(given)) globals.set(key, { type: value.type, slot: { value: value.value }, constant: true });
  functions.set('picture', [{ params: ['vec2'], returns: 'vec3', run: () => [0, 0, 0] }]);

  // Scopes, while a function is read: each a map of name to a slot in the frame.
  let scopes = [];
  let slots = 0;
  let returns = 'void';
  const lookup = (word, line) => {
    for (let k = scopes.length - 1; k >= 0; k -= 1) if (scopes[k].has(word)) return scopes[k].get(word);
    if (globals.has(word)) return globals.get(word);
    throw new Refused(line, `nothing is called ${word} here`);
  };
  const declare = (word, type, line, constant = false) => {
    if (scopes.length) {
      if (scopes.at(-1).has(word)) throw new Refused(line, `${word} is made twice here`);
      const one = { type, local: slots++, constant };
      scopes.at(-1).set(word, one);
      return one;
    }
    if (globals.has(word) || functions.has(word)) throw new Refused(line, `${word} is made twice`);
    const one = { type, slot: { value: undefined }, constant };
    globals.set(word, one);
    return one;
  };
  const typeAt = () => {
    const one = peek();
    if (one.kind === 'word' && TYPES.has(one.text)) return one.text;
    return null;
  };

  // Expressions.
  const zero = (type) => (typeof type === 'object' ? Array.from({ length: type.n }, () => zero(type.of)) : type === 'bool' ? false : sizeOf(type) > 1 ? new Array(sizeOf(type)).fill(0) : 0);
  const copy = (value) => (Array.isArray(value) ? value.map(copy) : value);

  const arithmetic = (op, a, b, line) => {
    const [ta, tb] = [a.type, b.type];
    if (typeof ta === 'object' || typeof tb === 'object') throw new Refused(line, `${op} cannot join a whole list`);
    if (ta === 'bool' || tb === 'bool') throw new Refused(line, `${op} cannot join true and false`);
    if (op === '%') {
      if (ta !== 'int' || tb !== 'int') throw new Refused(line, '% is for whole numbers: for a float, write mod(a, b)');
      return { type: 'int', run: (f) => { const y = b.run(f); return y === 0 ? 0 : Math.trunc(a.run(f) % y); } };
    }
    const mixed = (ta === 'int') !== (tb === 'int');
    if (mixed) throw new Refused(line, `${op} cannot join a whole number and a float: a whole number such as 2 is written 2.0 here`);
    if (ta === 'int') return { type: 'int', run: (f) => int(op, a.run(f), b.run(f)) };
    const fa = a.run;
    const fb = b.run;
    if (ta === 'mat2' || tb === 'mat2') {
      if (op === '*' && ta === 'mat2' && tb === 'vec2') return { type: 'vec2', run: (f) => { const m = fa(f), v = fb(f); return [m[0] * v[0] + m[2] * v[1], m[1] * v[0] + m[3] * v[1]]; } };
      if (op === '*' && ta === 'vec2' && tb === 'mat2') return { type: 'vec2', run: (f) => { const v = fa(f), m = fb(f); return [v[0] * m[0] + v[1] * m[1], v[0] * m[2] + v[1] * m[3]]; } };
      if (op === '*' && ta === 'mat2' && tb === 'mat2') return { type: 'mat2', run: (f) => { const m = fa(f), n = fb(f); return [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3]]; } };
      if ((ta === 'mat2' && tb === 'float') || (ta === 'float' && tb === 'mat2') || same(ta, tb)) return { type: 'mat2', run: (f) => each(op, fa(f), fb(f)) };
      throw new Refused(line, `${op} cannot join a ${typeName(ta)} and a ${typeName(tb)}`);
    }
    if (ta !== tb && ta !== 'float' && tb !== 'float') throw new Refused(line, `${op} cannot join a ${ta} and a ${tb}`);
    const type = ta === 'float' ? tb : ta;
    return { type, run: (f) => each(op, fa(f), fb(f)) };
  };
  const int = (op, x, y) => (op === '+' ? x + y : op === '-' ? x - y : op === '*' ? Math.imul(x, y) : y === 0 ? 0 : Math.trunc(x / y)) | 0;
  const one = (op, x, y) => (op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : x / y);
  const each = (op, x, y) => {
    if (Array.isArray(x) && Array.isArray(y)) return x.map((v, k) => one(op, v, y[k]));
    if (Array.isArray(x)) return x.map((v) => one(op, v, y));
    if (Array.isArray(y)) return y.map((v) => one(op, x, v));
    return one(op, x, y);
  };

  const primary = () => {
    const token = peek();
    if (token.kind === 'number') {
      next();
      const value = Number(token.text);
      return token.float ? { type: 'float', run: () => value } : { type: 'int', run: () => value | 0 };
    }
    if (is('(')) {
      next();
      const inner = expression();
      take(')');
      return inner;
    }
    if (is('true') || is('false')) {
      const value = next().text === 'true';
      return { type: 'bool', run: () => value };
    }
    const type = typeAt();
    if (type && type !== 'void') {
      next();
      if (is('[')) throw new Refused(token.line, 'a list made in one go, as float[2](…), is more than this reader takes');
      return constructor(type, args(), token.line);
    }
    if (token.kind !== 'word') throw new Refused(token.line, `${token.text || 'the end'} cannot stand here`);
    next();
    if (is('(')) return call(token.text, args(), token.line);
    const found = lookup(token.text, token.line);
    return variable(found);
  };
  const variable = (found) => {
    const run = 'local' in found ? (f) => f[found.local] : () => found.slot.value;
    const write = found.constant ? null : 'local' in found ? (f, value) => (f[found.local] = value) : (_, value) => (found.slot.value = value);
    return { type: found.type, run, write };
  };
  const args = () => {
    take('(');
    const all = [];
    if (is('void') && peek(1).text === ')') next();
    while (!is(')')) {
      all.push(assignment());
      if (!is(')')) take(',');
    }
    take(')');
    return all;
  };
  const constructor = (type, all, line) => {
    if (SCALARS.has(type)) {
      if (all.length !== 1 || typeof all[0].type === 'object' || sizeOf(all[0].type) < 1) throw new Refused(line, `${type}(…) is made from one number`);
      const [arg] = all;
      const first = sizeOf(arg.type) > 1 ? (f) => arg.run(f)[0] : arg.run;
      if (type === 'float') return { type, run: (f) => +first(f) };
      if (type === 'int') return { type, run: (f) => Math.trunc(+first(f)) | 0 };
      return { type, run: (f) => !!first(f) };
    }
    const n = sizeOf(type);
    if (all.some((one) => typeof one.type === 'object')) throw new Refused(line, `${type}(…) cannot be made from a list`);
    if (all.length === 1 && sizeOf(all[0].type) === 1) {
      const [arg] = all;
      if (type === 'mat2') return { type, run: (f) => { const x = +arg.run(f); return [x, 0, 0, x]; } };
      return { type, run: (f) => new Array(n).fill(+arg.run(f)) };
    }
    if (all.length === 1 && sizeOf(all[0].type) >= n && all[0].type !== 'mat2' && type !== 'mat2') {
      const [arg] = all;
      return { type, run: (f) => arg.run(f).slice(0, n) };
    }
    const count = all.reduce((sum, one) => sum + sizeOf(one.type), 0);
    if (count !== n) throw new Refused(line, `${type}(…) needs ${n} numbers, and is given ${count}`);
    return { type, run: (f) => all.flatMap((one) => { const value = one.run(f); return Array.isArray(value) ? value : [+value]; }) };
  };

  // The built-ins: by name, what each takes and gives. `g` is float or a vector, the same each time it stands.
  const BUILT = {
    sin: ['g', 'g'], cos: ['g', 'g'], tan: ['g', 'g'], asin: ['g', 'g'], acos: ['g', 'g'], exp: ['g', 'g'], log: ['g', 'g'], exp2: ['g', 'g'],
    log2: ['g', 'g'], sqrt: ['g', 'g'], inversesqrt: ['g', 'g'], floor: ['g', 'g'], ceil: ['g', 'g'], fract: ['g', 'g'], radians: ['g', 'g'],
    degrees: ['g', 'g'], normalize: ['g', 'g'], length: ['g', 'float'], abs: ['g', 'g'], sign: ['g', 'g'],
  };
  const fn = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, exp: Math.exp, log: Math.log, exp2: (x) => 2 ** x,
    log2: Math.log2, sqrt: Math.sqrt, inversesqrt: (x) => 1 / Math.sqrt(x), floor: Math.floor, ceil: Math.ceil, fract: (x) => x - Math.floor(x),
    radians: (x) => (x * Math.PI) / 180, degrees: (x) => (x * 180) / Math.PI, abs: Math.abs, sign: Math.sign,
  };
  const lift = (f) => (x) => (Array.isArray(x) ? x.map(f) : f(x));
  const dotOf = (a, b) => (Array.isArray(a) ? a.reduce((sum, x, k) => sum + x * b[k], 0) : a * b);
  const call = (word, all, line) => {
    const types = all.map((one) => one.type);
    const g = types[0];
    const refuse = (says) => {
      throw new Refused(line, says ?? `nothing called ${word} takes ${types.map(typeName).join(', ') || 'nothing'}: a whole number such as 2 is written 2.0`);
    };
    const own = functions.get(word);
    if (own) {
      const match = own.find((one) => one.params.length === types.length && one.params.every((type, k) => same(type, types[k])));
      if (!match) refuse();
      return { type: match.returns, run: (f) => match.run(all.map((one) => copy(one.run(f)))) };
    }
    if (lookupMaybe(word)) refuse(`${word} is not a function`);
    const runs = all.map((one) => one.run);
    const floaty = (k) => isFloaty(types[k]);
    if (word in BUILT) {
      if (all.length !== 1) refuse();
      if (word === 'abs' || word === 'sign') {
        if (g === 'int') return { type: 'int', run: (f) => fn[word](runs[0](f)) | 0 };
      }
      if (!floaty(0)) refuse();
      if (word === 'length') return { type: 'float', run: (f) => { const x = runs[0](f); return Math.sqrt(dotOf(x, x)); } };
      if (word === 'normalize') return { type: g, run: (f) => { const x = runs[0](f); const l = Math.sqrt(dotOf(x, x)); return Array.isArray(x) ? x.map((v) => v / l) : x / Math.abs(x); } };
      return { type: g, run: (f) => lift(fn[word])(runs[0](f)) };
    }
    // Those of two or three, which may take a float where the others are vectors.
    const pairwise = (h) => (x, y) => (Array.isArray(x) ? x.map((v, k) => h(v, Array.isArray(y) ? y[k] : y)) : h(x, y));
    const fits = (k, type) => same(types[k], type) || (types[k] === 'float' && isFloaty(type));
    switch (word) {
      case 'min':
      case 'max': {
        if (all.length !== 2) refuse();
        if (g === 'int' && types[1] === 'int') return { type: 'int', run: (f) => Math[word](runs[0](f), runs[1](f)) };
        if (!floaty(0) || !fits(1, g)) refuse();
        return { type: g, run: (f) => pairwise(Math[word])(runs[0](f), runs[1](f)) };
      }
      case 'clamp': {
        if (all.length !== 3) refuse();
        const clamp = (x, lo, hi) => Math.min(Math.max(x, lo), hi);
        if (g === 'int' && types[1] === 'int' && types[2] === 'int') return { type: 'int', run: (f) => clamp(runs[0](f), runs[1](f), runs[2](f)) };
        if (!floaty(0) || !((same(types[1], g) && same(types[2], g)) || (types[1] === 'float' && types[2] === 'float'))) refuse();
        return { type: g, run: (f) => { const x = runs[0](f), lo = runs[1](f), hi = runs[2](f); return Array.isArray(x) ? x.map((v, k) => clamp(v, Array.isArray(lo) ? lo[k] : lo, Array.isArray(hi) ? hi[k] : hi)) : clamp(x, lo, hi); } };
      }
      case 'mod':
        if (all.length !== 2 || !floaty(0) || !fits(1, g)) refuse(types.includes('int') ? 'mod takes floats: a whole number such as 2 is written 2.0' : undefined);
        return { type: g, run: (f) => pairwise((x, y) => x - y * Math.floor(x / y))(runs[0](f), runs[1](f)) };
      case 'pow':
        if (all.length !== 2 || !floaty(0) || !same(types[1], g)) refuse();
        return { type: g, run: (f) => pairwise((x, y) => x ** y)(runs[0](f), runs[1](f)) };
      case 'atan':
        if (all.length === 1 && floaty(0)) return { type: g, run: (f) => lift(Math.atan)(runs[0](f)) };
        if (all.length !== 2 || !floaty(0) || !same(types[1], g)) refuse();
        return { type: g, run: (f) => pairwise(Math.atan2)(runs[0](f), runs[1](f)) };
      case 'mix': {
        if (all.length !== 3 || !floaty(0) || !same(types[1], g) || !fits(2, g)) refuse();
        return { type: g, run: (f) => { const x = runs[0](f), y = runs[1](f), a = runs[2](f); return Array.isArray(x) ? x.map((v, k) => v + (y[k] - v) * (Array.isArray(a) ? a[k] : a)) : x + (y - x) * a; } };
      }
      case 'step':
        if (all.length !== 2 || !floaty(1) || !fits(0, types[1])) refuse();
        return { type: types[1], run: (f) => { const e = runs[0](f), x = runs[1](f); return Array.isArray(x) ? x.map((v, k) => (v < (Array.isArray(e) ? e[k] : e) ? 0 : 1)) : x < e ? 0 : 1; } };
      case 'smoothstep': {
        if (all.length !== 3 || !floaty(2) || !fits(0, types[2]) || !fits(1, types[2])) refuse();
        const s = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
        return { type: types[2], run: (f) => { const a = runs[0](f), b = runs[1](f), x = runs[2](f); return Array.isArray(x) ? x.map((v, k) => s(Array.isArray(a) ? a[k] : a, Array.isArray(b) ? b[k] : b, v)) : s(a, b, x); } };
      }
      case 'dot':
        if (all.length !== 2 || !floaty(0) || !same(types[1], g)) refuse();
        return { type: 'float', run: (f) => dotOf(runs[0](f), runs[1](f)) };
      case 'distance':
        if (all.length !== 2 || !floaty(0) || !same(types[1], g)) refuse();
        return { type: 'float', run: (f) => { const d = each('-', runs[0](f), runs[1](f)); return Math.sqrt(dotOf(d, d)); } };
      case 'cross':
        if (all.length !== 2 || g !== 'vec3' || types[1] !== 'vec3') refuse();
        return { type: 'vec3', run: (f) => { const a = runs[0](f), b = runs[1](f); return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; } };
      case 'reflect':
        if (all.length !== 2 || !floaty(0) || !same(types[1], g)) refuse();
        return { type: g, run: (f) => { const i = runs[0](f), n = runs[1](f); return each('-', i, each('*', n, 2 * dotOf(n, i))); } };
      default:
        refuse(`nothing is called ${word} here: is it spelled as it was made, and made above where it is used?`);
    }
  };
  const lookupMaybe = (word) => {
    for (let k = scopes.length - 1; k >= 0; k -= 1) if (scopes[k].has(word)) return scopes[k].get(word);
    return globals.get(word);
  };

  const postfix = () => {
    let left = primary();
    for (;;) {
      const token = peek();
      if (is('.')) {
        next();
        const what = next();
        const n = sizeOf(left.type);
        if (!(left.type in VECS)) throw new Refused(what.line, `.${what.text} is for a vector, and this is a ${typeName(left.type)}`);
        const set = SWIZZLE.find((letters) => [...what.text].every((c) => letters.includes(c)));
        const picks = set ? [...what.text].map((c) => set.indexOf(c)) : [];
        if (!set || picks.length > 4 || picks.some((k) => k >= n)) throw new Refused(what.line, `a ${left.type} has no .${what.text}`);
        const inner = left;
        const type = picks.length === 1 ? 'float' : `vec${picks.length}`;
        const write = inner.write && new Set(picks).size === picks.length ? (f, value) => { const whole = inner.run(f).slice(); picks.forEach((k, j) => (whole[k] = Array.isArray(value) ? value[j] : value)); inner.write(f, whole); } : null;
        left = { type, run: picks.length === 1 ? (f) => inner.run(f)[picks[0]] : (f) => { const v = inner.run(f); return picks.map((k) => v[k]); }, write };
        continue;
      }
      if (is('[')) {
        next();
        const index = expression();
        take(']');
        if (index.type !== 'int') throw new Refused(token.line, 'a place in a list is a whole number');
        const inner = left;
        const type = typeof inner.type === 'object' ? inner.type.of : inner.type in VECS ? 'float' : inner.type === 'mat2' ? 'vec2' : null;
        if (!type) throw new Refused(token.line, `a ${typeName(inner.type)} has no places to pick`);
        const length = typeof inner.type === 'object' ? inner.type.n : sizeOf(inner.type);
        const pick = (f) => { const k = index.run(f); if (k < 0 || k >= length) throw new Refused(token.line, `place ${k} is outside a list of ${length}`); return k; };
        const run = inner.type === 'mat2' ? (f) => { const m = inner.run(f), k = pick(f); return [m[2 * k], m[2 * k + 1]]; } : (f) => { const k = pick(f); return inner.run(f)[k]; };
        const write = inner.write && inner.type !== 'mat2' ? (f, value) => { const whole = inner.run(f).slice(); whole[pick(f)] = value; inner.write(f, whole); } : null;
        left = { type, run, write };
        continue;
      }
      if (is('++') || is('--')) {
        const op = next().text;
        left = step(left, op, false, token.line);
        continue;
      }
      return left;
    }
  };
  const step = (target, op, before, line) => {
    if (!target.write) throw new Refused(line, `${op} needs something that can be changed`);
    if (target.type !== 'int' && target.type !== 'float') throw new Refused(line, `${op} is for a number`);
    const by = op === '++' ? 1 : -1;
    return { type: target.type, run: (f) => { const was = target.run(f); target.write(f, was + by); return before ? was + by : was; } };
  };
  const unary = () => {
    const token = peek();
    if (is('-') || is('+')) {
      next();
      const inner = unary();
      if (typeof inner.type === 'object' || inner.type === 'bool') throw new Refused(token.line, `${token.text} is for a number`);
      return token.text === '+' ? inner : { type: inner.type, run: inner.type === 'int' ? (f) => -inner.run(f) | 0 : (f) => lift((x) => -x)(inner.run(f)) };
    }
    if (is('!')) {
      next();
      const inner = unary();
      if (inner.type !== 'bool') throw new Refused(token.line, '! is for true or false');
      return { type: 'bool', run: (f) => !inner.run(f) };
    }
    if (is('++') || is('--')) {
      const op = next().text;
      return step(unary(), op, true, token.line);
    }
    return postfix();
  };
  const LEVELS = [['||'], ['^^'], ['&&'], ['==', '!='], ['<', '>', '<=', '>='], ['+', '-'], ['*', '/', '%']];
  const binary = (level) => {
    if (level === LEVELS.length) return unary();
    let left = binary(level + 1);
    while (LEVELS[level].includes(peek().text) && peek().kind === 'sign') {
      const token = next();
      const right = binary(level + 1);
      const op = token.text;
      if (level <= 2) {
        if (left.type !== 'bool' || right.type !== 'bool') throw new Refused(token.line, `${op} joins true and false, and a number is neither`);
        const [a, b] = [left.run, right.run];
        left = { type: 'bool', run: op === '&&' ? (f) => a(f) && b(f) : op === '||' ? (f) => a(f) || b(f) : (f) => a(f) !== b(f) };
      } else if (level === 3) {
        if (!same(left.type, right.type)) throw new Refused(token.line, `${op} cannot compare a ${typeName(left.type)} and a ${typeName(right.type)}`);
        const [a, b] = [left.run, right.run];
        const equal = (x, y) => (Array.isArray(x) ? x.every((v, k) => equal(v, y[k])) : x === y);
        left = { type: 'bool', run: op === '==' ? (f) => equal(a(f), b(f)) : (f) => !equal(a(f), b(f)) };
      } else if (level === 4) {
        if (left.type !== right.type || (left.type !== 'float' && left.type !== 'int')) throw new Refused(token.line, left.type !== right.type && SCALARS.has(left.type) && SCALARS.has(right.type) ? `${op} cannot compare a whole number and a float: a whole number such as 2 is written 2.0 here` : `${op} compares two numbers of one kind`);
        const [a, b] = [left.run, right.run];
        left = { type: 'bool', run: op === '<' ? (f) => a(f) < b(f) : op === '>' ? (f) => a(f) > b(f) : op === '<=' ? (f) => a(f) <= b(f) : (f) => a(f) >= b(f) };
      } else left = arithmetic(op, left, right, token.line);
    }
    return left;
  };
  const ternary = () => {
    const test = binary(0);
    if (!is('?')) return test;
    const token = next();
    const yes = assignment();
    take(':');
    const no = assignment();
    if (test.type !== 'bool') throw new Refused(token.line, '? asks true or false, and this is a number');
    if (!same(yes.type, no.type)) throw new Refused(token.line, `the two sides of ? : are a ${typeName(yes.type)} and a ${typeName(no.type)}`);
    return { type: yes.type, run: (f) => (test.run(f) ? yes.run(f) : no.run(f)) };
  };
  const assignment = () => {
    const left = ternary();
    const op = peek().text;
    if (!['=', '+=', '-=', '*=', '/='].includes(op) || peek().kind !== 'sign') return left;
    const token = next();
    const right = assignment();
    if (!left.write) throw new Refused(token.line, 'this cannot be changed: is it a const, or no name at all?');
    const value = op === '=' ? right : arithmetic(op[0], left, right, token.line);
    if (!same(value.type, left.type)) throw new Refused(token.line, `a ${typeName(left.type)} cannot be given a ${typeName(value.type)}${left.type === 'float' && value.type === 'int' ? ': a whole number such as 2 is written 2.0 here' : ''}`);
    return { type: left.type, run: (f) => { const v = copy(value.run(f)); left.write(f, v); return v; } };
  };
  const expression = () => {
    let left = assignment();
    while (is(',')) {
      next();
      const right = assignment();
      const a = left;
      left = { type: right.type, run: (f) => (a.run(f), right.run(f)) };
    }
    return left;
  };

  // Statements: each a function of the frame, which gives back what stops it (a return, a break or a continue), or nothing.
  const BREAK = { stop: 'break' };
  const CONTINUE = { stop: 'continue' };
  const declaration = (constant) => {
    const line = peek().line;
    const type = next().text;
    if (type === 'void') throw new Refused(line, 'nothing can be of the type void');
    const made = [];
    for (;;) {
      const word = name();
      let whole = type;
      if (is('[')) {
        next();
        const size = next();
        if (size.kind !== 'number' || size.float) throw new Refused(size.line, 'a list is as long as a whole number written out');
        take(']');
        whole = { of: type, n: Number(size.text) };
      }
      let first = null;
      if (is('=')) {
        next();
        first = assignment();
        if (!same(first.type, whole)) throw new Refused(line, `${word} is a ${typeName(whole)}, and is given a ${typeName(first.type)}${whole === 'float' && first.type === 'int' ? ': a whole number such as 2 is written 2.0 here' : ''}`);
      } else if (constant) throw new Refused(line, `a const ${word} has to be given its value where it is made`);
      const slot = declare(word, whole, line, constant);
      const init = first;
      made.push(scopes.length ? (f) => void (f[slot.local] = init ? copy(init.run(f)) : zero(whole)) : () => void (slot.slot.value = init ? copy(init.run([])) : zero(whole)));
      if (!is(',')) break;
      next();
    }
    take(';');
    return (f) => {
      for (const one of made) one(f);
    };
  };
  const statement = () => {
    const token = peek();
    if (is('{')) return block();
    if (is(';')) {
      next();
      return () => undefined;
    }
    if (is('const')) {
      next();
      if (!typeAt()) throw new Refused(token.line, 'a type is wanted after const');
      return declaration(true);
    }
    if (typeAt() && !(peek(1).text === '(')) return declaration(false);
    if (is('if')) {
      next();
      take('(');
      const test = expression();
      take(')');
      if (test.type !== 'bool') throw new Refused(token.line, 'if asks true or false, and this is a number');
      const yes = scoped(statement);
      let no = null;
      if (is('else')) {
        next();
        no = scoped(statement);
      }
      return (f) => (test.run(f) ? yes(f) : no ? no(f) : undefined);
    }
    if (is('for')) {
      next();
      take('(');
      scopes.push(new Map());
      const init = is(';') ? (next(), () => undefined) : typeAt() ? declaration(false) : (() => { const e = expression(); take(';'); return (f) => void e.run(f); })();
      const test = is(';') ? null : expression();
      take(';');
      const after = is(')') ? null : expression();
      take(')');
      if (test && test.type !== 'bool') throw new Refused(token.line, 'a loop goes on while something is true, and this is a number');
      const body = scoped(statement);
      scopes.pop();
      return (f) => {
        let rounds = 0;
        for (init(f); !test || test.run(f); after && after.run(f)) {
          if ((rounds += 1) > 100000) throw new Refused(token.line, 'this loop goes round more than 100,000 times for one dot');
          const stop = body(f);
          if (stop === BREAK) break;
          if (stop && stop !== CONTINUE) return stop;
        }
        return undefined;
      };
    }
    if (is('return')) {
      next();
      if (is(';')) {
        next();
        if (returns !== 'void') throw new Refused(token.line, `this function gives a ${typeName(returns)}, and returns nothing`);
        return () => ({ stop: 'return', value: undefined });
      }
      const value = expression();
      take(';');
      if (!same(value.type, returns)) throw new Refused(token.line, `this function gives a ${typeName(returns)}, and returns a ${typeName(value.type)}${returns === 'float' && value.type === 'int' ? ': a whole number such as 2 is written 2.0 here' : ''}`);
      return (f) => ({ stop: 'return', value: copy(value.run(f)) });
    }
    if (is('break') || is('continue')) {
      const what = next().text;
      take(';');
      return what === 'break' ? () => BREAK : () => CONTINUE;
    }
    if (is('while') || is('do') || is('switch') || is('discard') || is('struct')) throw new Refused(token.line, `${token.text} is more than this reader takes`);
    const value = expression();
    take(';');
    return (f) => void value.run(f);
  };
  const scoped = (read) => {
    scopes.push(new Map());
    const one = read();
    scopes.pop();
    return one;
  };
  const block = () => {
    take('{');
    scopes.push(new Map());
    const all = [];
    while (!is('}')) {
      if (peek().kind === 'end') throw new Refused(peek().line, 'a { is never closed: look for a missing }');
      all.push(statement());
    }
    take('}');
    scopes.pop();
    return (f) => {
      for (const one of all) {
        const stop = one(f);
        if (stop) return stop;
      }
      return undefined;
    };
  };

  // The whole: globals and functions, in order.
  const setup = [];
  while (peek().kind !== 'end') {
    const token = peek();
    if (is('precision') || is('uniform') || is('in') || is('out') || is('layout')) throw new Refused(token.line, `${token.text} lines are Moonforge's to write, not a lesson's`);
    const constant = is('const') ? (next(), true) : false;
    const type = typeAt();
    if (!type) throw new Refused(token.line, `${peek().text || 'the end'} cannot begin a line here: a type such as float or vec3 is wanted`);
    if (peek(1).kind === 'word' && peek(2).text === '(' && !constant) {
      next();
      const word = name();
      take('(');
      const params = [];
      scopes = [new Map()];
      slots = 0;
      while (!is(')')) {
        if (is('in') || is('out') || is('inout') || is('const')) throw new Refused(peek().line, `${peek().text} before a parameter is more than this reader takes`);
        const ptype = typeAt();
        if (!ptype || ptype === 'void') {
          if (is('void') && peek(1).text === ')') {
            next();
            break;
          }
          throw new Refused(peek().line, 'a parameter begins with its type');
        }
        next();
        const pname = name();
        params.push({ type: ptype, slot: declare(pname, ptype, token.line) });
        if (!is(')')) take(',');
      }
      take(')');
      const types = params.map((one) => one.type);
      const list = functions.get(word) ?? [];
      if (globals.has(word)) throw new Refused(token.line, `${word} is made twice`);
      if (list.some((one) => one.params.every((t, k) => same(t, types[k])) && one.params.length === types.length)) throw new Refused(token.line, `${word} is written twice`);
      const made = { params: types, returns: type, run: null };
      returns = type;
      // A function is known only below itself: it cannot call itself, as none can in GLSL.
      const body = block();
      list.push(made);
      functions.set(word, list);
      const size = slots;
      made.run = (values) => {
        const frame = new Array(size);
        params.forEach((one, k) => (frame[one.slot.local] = values[k]));
        const stop = body(frame);
        if (type !== 'void' && !(stop && stop.stop === 'return')) throw new Refused(token.line, `${word} came to its end without giving a ${type}`);
        return stop?.value;
      };
      scopes = [];
      continue;
    }
    setup.push(declaration(constant));
  }
  const colour = functions.get('colour')?.find((one) => one.params.length === 1 && one.params[0] === 'vec2' && one.returns === 'vec3');
  if (!colour) throw new Refused(list.at(-1).line, 'There has to be a function called colour that takes a vec2 and gives a vec3.');
  for (const one of setup) one([]);
  return {
    /** The colour of the dot at p, clamped as the picture is. */
    colour(p, time = 0) {
      if (globals.has('time')) globals.get('time').slot.value = time;
      for (const one of setup) one([]);
      return colour.run([[p[0], p[1]]]).map((v) => Math.min(1, Math.max(0, Number.isFinite(v) ? v : 0)));
    },
  };
}

/** Compiled with what Moonforge gives every shader: time, the size of a dot as `pixel`, and picture, which here is black. */
export const shaderOf = (code) => compile(code, { given: { time: { type: 'float', value: 0 }, pixel: { type: 'float', value: 2 / 64 } } });

/** The small picture a check looks at, 64 dots square, the top row first: drawn only at the dots asked for, black elsewhere. */
export function dotsOf(drawn, time, wanted, size = 64) {
  const bright = new Float32Array(size * size);
  const rgb = new Float32Array(size * size * 3);
  for (const at of wanted) {
    const p = [((at % size) + 0.5) / size * 2 - 1, 1 - (Math.floor(at / size) + 0.5) / size * 2];
    const [r, g, b] = drawn.colour(p, time);
    rgb.set([r, g, b], at * 3);
    bright[at] = (r + g + b) / 3;
  }
  return { size, bright, rgb };
}
