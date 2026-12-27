// What a worker of the frame does where a language brings none of its own: it runs one JavaScript program, and is thrown away. It is no
// module: scripts/runner.mjs puts its text into runner.html, with `gathering`, the one rule for what is printed, ahead of it.
//
// It is told and says what any worker of the frame is told and says:
//   { files }   the bytes it needs, none here. It answers { ready: … }, or { none: why } where it cannot run anything
//   { text }    a program, whole. It answers { output } and { errors } as they are printed, { cut: true } once where more was printed than
//               is kept, and last { over: { exit, ms, broke } }
//
// A program runs as a script does, by an address made here of its text, since the frame's policy refuses JavaScript made from words. It is
// over once nothing of it waits: no timer, and no answer it asked for. What it prints is written as whoever learnt it from a book expects:
// [ 1, 2 ], { a: 1 }.

/* global gathering */

const own = (name) => (typeof self[name] === 'function' ? self[name].bind(self) : null);
const say = own('postMessage');
const [wait, unwait, repeat, load, ask] = ['setTimeout', 'clearTimeout', 'setInterval', 'importScripts', 'fetch'].map(own);
const now = performance.now.bind(performance);
const addressOf = URL.createObjectURL.bind(URL);
const printed = gathering(say);

/** The program's address, and where it has got to. */
let [address, began, last, isOver, isModule, turn] = ['', 0, 0, false, false, 0];
/** What the program still waits for: its timers, and what it asked for. */
const waiting = new Set();

function end(exit) {
  if (isOver) return;
  isOver = true;
  printed.flush();
  say({ over: { exit, ms: last - began, broke: null } });
}
/** Looked at two turns later, since a promise nobody caught is told of a turn after the one it broke in. */
function settle() {
  printed.flush();
  const mine = (turn += 1);
  wait(() => {
    last = now();
    wait(() => mine === turn && !waiting.size && end(0));
  });
}

// ---- What it prints ----

const quoted = (text) => {
  const mark = ["'", '"', '`'].find((one) => !text.includes(one)) ?? "'";
  const out = text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
  return mark + (text.includes(mark) ? out.replaceAll(mark, `\\${mark}`) : out) + mark;
};
/** As wide as a line gets before what is in it stands on lines of its own, and the most of a list that is written out. */
const [WIDE, MOST] = [72, 100];
const isError = (one) => typeof one === 'object' && one !== null && typeof one.message === 'string' && typeof one.name === 'string' && (one instanceof Error || 'stack' in one);
const errorSaid = (one) => (one.message ? `${one.name}: ${one.message}` : one.name);

function laid(name, [open, close], parts) {
  const head = name ? `${name} ` : '';
  if (!parts.length) return `${head}${open}${close}`;
  const line = `${head}${open} ${parts.join(', ')} ${close}`;
  if (line.length <= WIDE && !line.includes('\n')) return line;
  // Short things of a list share a line; anything else has one to itself.
  const lines = [];
  const isShort = open === '[' && parts.every((one) => one.length <= 12 || one.startsWith('... '));
  for (const part of parts) {
    if (isShort && lines.length && lines.at(-1).length + part.length + 2 <= WIDE) lines[lines.length - 1] += `, ${part}`;
    else lines.push(part);
  }
  return `${head}${open}\n${lines.map((one) => `  ${one.replace(/\n/g, '\n  ')}`).join(',\n')}\n${close}`;
}
const upTo = (all, write) => [...all.slice(0, MOST).map(write), ...(all.length > MOST ? [`... ${all.length - MOST} more item${all.length > MOST + 1 ? 's' : ''}`] : [])];

/** A value in words, as it stands inside another. */
function shown(one, above = []) {
  if (typeof one === 'string') return quoted(one);
  if (typeof one === 'bigint') return `${one}n`;
  if (typeof one === 'function') {
    const isClass = /^class\b/.test(Function.prototype.toString.call(one));
    return isClass ? `[class ${one.name || '(anonymous)'}]` : `[Function${one.name ? `: ${one.name}` : ' (anonymous)'}]`;
  }
  if (Object.is(one, -0)) return '-0';
  if (one === null || typeof one !== 'object') return String(one);
  if (above.includes(one)) return '[Circular]';
  if (isError(one)) return above.length ? `[${errorSaid(one)}]` : errorSaid(one);
  if (one instanceof Date) return Number.isNaN(one.getTime()) ? 'Invalid Date' : one.toISOString();
  if (one instanceof RegExp) return String(one);
  const proto = Object.getPrototypeOf(one);
  const name = proto === null ? '[Object: null prototype]' : typeof proto.constructor === 'function' ? proto.constructor.name : '';
  const isList = Array.isArray(one);
  if (above.length > 2) return isList ? '[Array]' : `[${name || 'Object'}]`;
  const within = (each) => shown(each, [...above, one]);
  const keyed = (keys) =>
    keys.map((key) => {
      const { get, set } = Object.getOwnPropertyDescriptor(one, key) ?? {};
      const called = typeof key === 'symbol' ? `[${String(key)}]` : /^[A-Za-z_$][\w$]*$/.test(key) ? key : quoted(key);
      return `${called}: ${get ? (set ? '[Getter/Setter]' : '[Getter]') : set ? '[Setter]' : within(one[key])}`;
    });
  const keys = [...Object.keys(one), ...Object.getOwnPropertySymbols(one).filter((key) => Object.prototype.propertyIsEnumerable.call(one, key))];
  if (isList || (ArrayBuffer.isView(one) && !(one instanceof DataView))) {
    const items = Array.from({ length: Math.min(one.length, MOST) }, (_, at) => (at in one ? within(one[at]) : '<empty>'));
    if (one.length > MOST) items.push(`... ${one.length - MOST} more item${one.length > MOST + 1 ? 's' : ''}`);
    // Typed lists have a key for each number they hold, which are told already.
    const more = isList ? keyed(keys.filter((key) => typeof key === 'symbol' || !/^\d+$/.test(key))) : [];
    return laid(isList && name === 'Array' ? '' : `${name}(${one.length})`, '[]', [...items, ...more]);
  }
  if (one instanceof Map) return laid(`${name}(${one.size})`, '{}', upTo([...one], ([key, value]) => `${within(key)} => ${within(value)}`));
  if (one instanceof Set) return laid(`${name}(${one.size})`, '{}', upTo([...one], within));
  return laid(name === 'Object' ? '' : name, '{}', keyed(keys));
}
const plain = (one) => (typeof one === 'string' ? one : shown(one));

/** What is printed of all that was given at once, with the marks of its first (`%s`, `%d`) filled in. */
function line(given) {
  const rest = [...given];
  if (typeof rest[0] === 'string' && rest.length > 1) {
    const first = rest.shift();
    const filled = first.replace(/%[sdifjoOc%]/g, (mark) => {
      if (mark === '%%') return '%';
      if (!rest.length) return mark;
      const one = rest.shift();
      if (mark === '%c') return '';
      if (mark === '%s') return plain(one);
      if (mark === '%j') return String(JSON.stringify(one));
      if (mark === '%o' || mark === '%O') return shown(one);
      if (typeof one === 'bigint') return `${one}n`;
      return String(typeof one === 'symbol' ? NaN : mark === '%d' ? Number(one) : mark === '%i' ? Number.parseInt(one, 10) : Number.parseFloat(one));
    });
    rest.unshift(filled);
  }
  return rest.map(plain).join(' ');
}

let inset = '';
const print = (which) => (...given) => printed.write(which, `${inset}${line(given).replace(/\n/g, `\n${inset}`)}\n`);
const [out, wrong] = [print('output'), print('errors')];
const [counts, clocks] = [new Map(), new Map()];
const took = (name) => `${name}: ${(now() - clocks.get(name)).toFixed(3)}ms`;
const PRINTS = {
  log: out,
  info: out,
  debug: out,
  dir: (one) => out(one),
  table: (one) => out(one),
  error: wrong,
  warn: wrong,
  trace: (...given) => wrong('Trace:', ...given),
  assert: (holds, ...given) => void (holds || wrong(...(given.length ? ['Assertion failed:', ...given] : ['Assertion failed']))),
  group: (...given) => {
    if (given.length) out(...given);
    inset += '  ';
  },
  groupEnd: () => void (inset = inset.slice(2)),
  count: (name = 'default') => {
    counts.set(name, (counts.get(name) ?? 0) + 1);
    out(`${name}: ${counts.get(name)}`);
  },
  countReset: (name = 'default') => void counts.delete(name),
  time: (name = 'default') => void clocks.set(name, now()),
  timeLog: (name = 'default', ...given) => clocks.has(name) && out(took(name), ...given),
  timeEnd: (name = 'default') => {
    if (clocks.has(name)) out(took(name));
    clocks.delete(name);
  },
  clear: () => {},
};
PRINTS.groupCollapsed = PRINTS.group;

// ---- What goes wrong ----

/** What Node has and a page has not. */
const NODES = new Set(['require', 'process', 'module', 'exports', 'Buffer', '__dirname', '__filename', 'global', 'setImmediate', 'clearImmediate']);
const IN_PAGE = 'this runs in the page, where there is no Node and nothing of the computer can be reached.';

/** The lines of the program an error came through, the one it broke in last, as Python has them. */
function places(error) {
  const found = [];
  for (const one of String(error?.stack ?? '').split('\n')) {
    const at = one.indexOf(address);
    const line = at < 0 ? null : /^:(\d+)/.exec(one.slice(at + address.length))?.[1];
    if (!line) continue;
    const name = one.slice(0, at).replace(/^\s*at /, '').replace(/^async /, '').replace(/[\s(@]+$/, '');
    found.push(`line ${line}${/^[\w$. ]+$/.test(name) && !/ code$/.test(name) ? `, in ${name}` : ''}`);
  }
  return found.slice(0, 10).reverse();
}
/** Why it broke, in the error's own words, and in ours where it asked for what a page has not. */
function broke(error, message = '', line = 0) {
  if (isOver) return;
  last = now();
  const at = places(error);
  if (!at.length && line) at.push(`line ${line}`);
  const says = isError(error) ? errorSaid(error) : error === undefined && message ? message : `Uncaught ${shown(error)}`;
  const name = error?.name === 'ReferenceError' ? /^(?:Can't find variable: )?([\w$]+)/.exec(error.message)?.[1] : null;
  const more = NODES.has(name) ? [`There is no ${name} here: ${IN_PAGE}`] : isModule && error?.name === 'TypeError' && /\b(?:module|import)/i.test(error.message) ? [`Nothing can be imported here: ${IN_PAGE}`] : [];
  inset = '';
  wrong([...at, says, ...more].join('\n'));
  end(1);
}
/** What a browser says of a script that has what only a module may have, before anything of it has run. */
const OF_A_MODULE = /^(?:Cannot use import statement|Cannot use 'import\.meta'|Unexpected token 'export'$|await is only valid|import declarations may only|export declarations may only)/;

/** What a browser may put ahead of why a script cannot be read: how it was loaded, which is ours to know and no word of the program's. */
const HOW_LOADED = /^(Uncaught SyntaxError: )?Failed to execute 'importScripts' on '\w+': /;
const unloaded = (text) => String(text ?? '').replace(HOW_LOADED, '$1');

self.addEventListener('error', (event) => {
  event.preventDefault();
  const { error, lineno } = event;
  const message = unloaded(event.message);
  // Taken off the error itself, once, so that what is looked for and what is shown are the same words.
  if (error?.name === 'SyntaxError' && HOW_LOADED.test(error.message)) error.message = unloaded(error.message);
  if (isModule || error?.name !== 'SyntaxError' || !OF_A_MODULE.test(error.message)) return broke(error, message, lineno);
  isModule = true;
  const whole = {};
  waiting.add(whole);
  import(address).then(() => (waiting.delete(whole), settle()), (why) => broke(why));
});
self.addEventListener('unhandledrejection', (event) => {
  event.preventDefault();
  broke(event.reason);
});

// ---- What the program is given ----

/** A name of the worker's as the program has it; with nothing to put there, the name is gone. */
function give(name, value) {
  for (let at = self; at && value === undefined; at = Object.getPrototypeOf(at)) delete at[name];
  if (value !== undefined) Object.defineProperty(self, name, { value, writable: true, configurable: true });
}
const timer = (begin, isOnce) => (does, ms, ...given) => {
  const id = begin(() => {
    if (isOnce) waiting.delete(id);
    try {
      does(...given);
    } finally {
      settle();
    }
  }, ms);
  waiting.add(id);
  return id;
};
const cleared = (id) => {
  unwait(id);
  if (waiting.delete(id)) settle();
};
give('console', PRINTS);
give('setTimeout', timer(wait, true));
give('setInterval', timer(repeat, false));
give('clearTimeout', cleared);
give('clearInterval', cleared);
// It is refused, as everything a program asks of a network is; until that is said, the program is not over.
if (ask)
  give('fetch', (...given) => {
    const one = {};
    waiting.add(one);
    return ask(...given).finally(() => (waiting.delete(one), settle()));
  });
// What it says goes by what it prints: a program that spoke to the frame itself, without end, would swamp it.
give('postMessage');
give('close');
// What runs a program of another language that was turned into JavaScript (turned.ts): the program is given what prints its words just as they
// are, and gives back what it ended with, and why where it broke. No name can be written like this one, so no program comes upon it by chance.
give('run what was turned', (program) => {
  const { exit, errors } = program((text) => printed.write('output', text));
  if (errors) printed.write('errors', errors.endsWith('\n') ? errors : `${errors}\n`);
  last = now();
  end(exit);
});

self.addEventListener('message', ({ data }) => {
  if (typeof data?.text !== 'string') return say({ ready: true });
  address = addressOf(new Blob([data.text], { type: 'text/javascript' }));
  // In a turn of its own, so that what goes wrong is told as an error of the worker's, which knows its line also where nothing ran.
  wait(() => {
    began = last = now();
    try {
      load(address);
    } finally {
      settle();
    }
  });
});
