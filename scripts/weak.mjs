// How many slightly wrong answers the checks of the lessons in Python and in WGSL call right:
// courses.mjs weak <folder…> [--only words] [--most n] runs it.
//
// It takes the answer of each program that has tests or expect, changes one place in it as a person might get it wrong, and judges that just
// as an answer is judged. It is a measure and not a test: what it finds may well mean the same as the answer, which is for a reader to say,
// so it ends well whatever it finds, and check.mjs does not run it.
//
// Only what the learner writes is changed: a line that is in the program it begins with, but for its remark, is let be, and so is every
// string and remark. The kinds of change:
//   bound     < for <= and > for >=, and the other way round
//   sign      + for -, and the other way round, also in += and before a number
//   number    0 for 1, 1 for 0 or 2, and any other whole number one off. A number with a point is let be, but for 0.0 and 1.0
//   logic     and for or, and the other way round
//   not       a `not` left out, also of `not in` and `is not`
//   least     min for max, and the other way round
//   order     two arguments that stand beside each other on one line, the other way round
//   left out  a whole statement, with `pass` in its place. The head of a block and an import are let be: without them nothing runs
//
// Not tried, for they are sure to mean the same or to break: the arguments of min and max the other way round, those of isinstance, and - for
// + beside a string.
//
// In WGSL the kinds are the same, with && and || for and and or, but for `not`, and with these besides:
//   number    the numbers in a line that begins with //! too, and any number with a point: a whole one off, or half as much again
//   equal     == for !=, and the other way round
//   seat      .x for .y, and the other way round
//   name      a list for another of the same type, and a name made in a function for the one made before it
// A statement left out leaves nothing in its place, and none that makes a name is, for without it nothing runs. A program in WGSL is judged
// as the check judges it, by both the ways the reader runs it (scripts/wgsl.mjs); a change the reader cannot run is counted apart.

import { createHash } from 'node:crypto';
import { dataLines } from '../src/hall/data.ts';
import { answerOf, prepared } from '../src/program.ts';
import { eitherWay } from './wgsl.mjs';

/** The most changes tried for a program where --most does not say, and how many are run at once: this machine is not ours alone. */
const MOST = 6;
const AT_ONCE = 2;

const KEYWORDS = new Set('False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield'.split(' '));
/** What begins a statement that is not left out: the head of a block, an import, and what does nothing. */
const LET_STAND = new Set('@ async class def elif else except finally for from global if import nonlocal pass try while with ...'.split(' '));
/** Calls whose arguments mean the same the other way round, or that only break. */
const EITHER_WAY = new Set('min max gcd lcm isclose isinstance'.split(' '));
const SWAPS = {
  bound: { '<': '<=', '<=': '<', '>': '>=', '>=': '>' },
  sign: { '+': '-', '-': '+', '+=': '-=', '-=': '+=' },
  logic: { and: 'or', or: 'and' },
  least: { min: 'max', max: 'min' },
};

const STRING = /(?:[rbuf]|rb|br|rf|fr)?("""|'''|"|')/iy;
const NUMBER = /(?:0[xob][\da-f_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:e[-+]?\d+)?j?)/iy;
const NAME = /[\p{L}_][\p{L}\p{N}_]*/uy;
const SIGN = /\*\*=|\/\/=|>>=|<<=|\.\.\.|->|:=|[-+*/%@&|^<>=!]=|\*\*|\/\/|<<|>>|[^\s]/y;

/** A program in Python as its strings, remarks, numbers, names and signs: each with where it is, the lines it is on, counted from 0, how
 *  many brackets it stands in, and whether a statement begins with it. */
export function piecesOf(code) {
  const pieces = [];
  let [at, line, depth, isFirst] = [0, 0, 0, true];
  const taken = (shape) => ((shape.lastIndex = at), shape.exec(code));
  while (at < code.length) {
    const letter = code[at];
    if (letter === '\n') {
      if (!depth) isFirst = true;
      [at, line] = [at + 1, line + 1];
      continue;
    }
    // A line that ends in \ goes on in the next.
    if (letter === '\\' && code[at + 1] === '\n') {
      [at, line] = [at + 2, line + 1];
      continue;
    }
    if (/\s/.test(letter)) {
      at += 1;
      continue;
    }
    let [kind, end] = ['', at];
    const quote = taken(STRING);
    if (letter === '#') [kind, end] = ['remark', code.indexOf('\n', at) < 0 ? code.length : code.indexOf('\n', at)];
    else if (quote) {
      kind = 'string';
      end = at + quote[0].length;
      while (end < code.length && !code.startsWith(quote[1], end) && (quote[1].length > 1 || code[end] !== '\n')) end += code[end] === '\\' ? 2 : 1;
      end = Math.min(code.length, end + quote[1].length);
    } else
      for (const [name, shape] of [['number', NUMBER], ['name', NAME], ['sign', SIGN]]) {
        const found = taken(shape);
        if (!found) continue;
        [kind, end] = [name, at + found[0].length];
        break;
      }
    const text = code.slice(at, end);
    if (kind === 'sign' && /^[)\]}]$/.test(text)) depth = Math.max(0, depth - 1);
    const last = line + text.split('\n').length - 1;
    pieces.push({ kind, text, at, end, line, last, depth, isFirst: isFirst && kind !== 'remark' });
    if (kind === 'sign' && /^[([{]$/.test(text)) depth += 1;
    if (kind !== 'remark') isFirst = false;
    [at, line] = [end, last];
  }
  return pieces;
}

/** The lines of a program, each without its remark and the space at its end. */
function bareLines(code, pieces) {
  const lines = code.split('\n');
  const starts = [];
  lines.reduce((at, line) => (starts.push(at), at + line.length + 1), 0);
  for (const { kind, at, line } of pieces) if (kind === 'remark') lines[line] = lines[line].slice(0, at - starts[line]);
  return lines.map((line) => line.trimEnd());
}

/** The arguments of the call whose bracket is at this place among the pieces, each as its pieces; none where a comma may be something else's. */
function argumentsAt(pieces, open) {
  const { depth } = pieces[open];
  const all = [[]];
  for (const one of pieces.slice(open + 1)) {
    if (one.depth === depth && one.text === ')') return all;
    if (one.depth === depth + 1 && (one.text === 'lambda' || one.text === 'for')) return [];
    if (one.depth === depth + 1 && one.text === ',') all.push([]);
    else all.at(-1).push(one);
  }
  return [];
}

/** Every change of one place in an answer, only in lines that are not in the program it begins with: its kind, where it is, what is put
 *  there, and the line before and after. `pick` gives a number below the one it is handed, always the same for the same words. */
function allChanges(start, answer, pick) {
  const pieces = piecesOf(answer);
  const code = pieces.filter(({ kind }) => kind !== 'remark');
  const had = new Set(bareLines(start, piecesOf(start)));
  const isOwn = bareLines(answer, pieces).map((line) => !had.has(line));
  const own = ({ line, last }) => isOwn.slice(line, last + 1).every(Boolean);
  const lines = answer.split('\n');
  const found = [];
  const change = (kind, { at, line }, end, put) => {
    const code = answer.slice(0, at) + put + answer.slice(end);
    found.push({ kind, at, line: line + 1, code, before: lines[line].trim(), after: code.split('\n')[line].trim() });
  };
  code.forEach((one, i) => {
    if (one.isFirst && !LET_STAND.has(one.text)) {
      const next = code.findIndex((each, j) => j > i && each.isFirst);
      const whole = code.slice(i, next < 0 ? undefined : next);
      const [from, to] = [one.line, whole.at(-1).last];
      // Words alone, such as those that say what a function does, do nothing.
      if (own({ line: from, last: to }) && whole.some(({ kind }) => kind !== 'string')) {
        const text = answer.slice(0, one.at) + 'pass' + answer.slice(whole.at(-1).end);
        found.push({ kind: 'left out', at: one.at, line: from + 1, code: text, before: lines.slice(from, to + 1).map((line) => line.trim()).join(' '), after: '(left out)' });
      }
    }
    if (one.kind === 'string' || !own(one)) return;
    const [before, after] = [code[i - 1], code[i + 1]];
    const isAfterValue = before && !one.isFirst && (before.kind === 'sign' ? /^[)\]}]$/.test(before.text) : !KEYWORDS.has(before.text));
    if (one.kind === 'sign') {
      if (SWAPS.bound[one.text]) change('bound', one, one.end, SWAPS.bound[one.text]);
      const isBesideString = [before, after].some((each) => each?.kind === 'string');
      if (SWAPS.sign[one.text] && !isBesideString && (isAfterValue || one.text === '-')) change('sign', one, one.end, SWAPS.sign[one.text]);
      if (one.text === '(' && isAfterValue && !['def', 'class'].includes(code[i - 2]?.text) && !EITHER_WAY.has(before.text)) {
        const all = argumentsAt(code, i);
        const isPlain = (each) => each?.length && own(each[0]) && each[0].line === each.at(-1).last && !/^\*/.test(each[0].text) && !each.some(({ text, depth }) => text === '=' && depth === one.depth + 1);
        const textOf = (each) => answer.slice(each[0].at, each.at(-1).end);
        all.slice(1).forEach((other, j) => {
          const first = all[j];
          if (!isPlain(first) || !isPlain(other) || first[0].line !== other[0].line || textOf(first) === textOf(other)) return;
          change('order', first[0], other.at(-1).end, textOf(other) + answer.slice(first.at(-1).end, other[0].at) + textOf(first));
        });
      }
    } else if (one.kind === 'number') {
      const point = { '0.0': '1.0', '1.0': '0.0' }[one.text];
      const whole = /^\d+$/.test(one.text) ? Number(one.text) : null;
      const near = whole === 0 ? 1 : whole === 1 ? pick(`${one.at} one`, 2) * 2 : whole + (pick(`${one.at} off`, 2) ? 1 : -1);
      if (point || whole !== null) change('number', one, one.end, point ?? String(near));
    } else {
      if (SWAPS.logic[one.text]) change('logic', one, one.end, SWAPS.logic[one.text]);
      if (one.text === 'not' && after) change('not', one, after.at, '');
      if (SWAPS.least[one.text] && after?.text === '(') change('least', one, one.end, SWAPS.least[one.text]);
    }
  });
  return found;
}

const WGSL = /(?<told>\/\/![^\n]*)|(?<remark>\/\/[^\n]*)|(?<number>(?:\d+\.\d*|\.\d+|\d+)(?:e[-+]?\d+)?[iuf]?)|(?<name>[\p{L}_][\p{L}\p{N}_]*)|(?<sign><<=|>>=|\+\+|--|->|[-+*/%&|^=!<>]=|&&|\|\||<<|>>|[^\s])/giu;
const WGSL_SWAPS = {
  bound: SWAPS.bound,
  sign: SWAPS.sign,
  logic: { '&&': '||', '||': '&&' },
  equal: { '==': '!=', '!=': '==' },
  least: { ...SWAPS.least, atomicMin: 'atomicMax', atomicMax: 'atomicMin' },
};
const WGSL_STAND = new Set('@ { } ; const else fn for if let var while'.split(' '));
/** The same as `allChanges`, of an answer in WGSL. */
function allChangesInWgsl(start, answer, pick) {
  const bare = (line) => (line.trim().startsWith('//!') ? line : line.replace(/\/\/.*$/, '')).trim();
  const had = new Set(start.split('\n').map(bare));
  const lines = answer.split('\n');
  const isOwn = lines.map((line) => bare(line) !== '' && !had.has(bare(line)));
  const lineAt = (at) => answer.slice(0, at).split('\n').length - 1;
  const [code, found] = [[], []];
  const change = (kind, at, end, put) => {
    const line = lineAt(at);
    const text = answer.slice(0, at) + put + answer.slice(end);
    found.push({ kind, at, line: line + 1, code: text, before: lines[line].trim(), after: text.split('\n')[line].trim() || '(left out)' });
  };
  const number = (text, at) => {
    const [, digits, ends] = /^(.*?)([iuf]?)$/i.exec(text);
    const n = Number(digits);
    const near = n === 0 ? 1 : n === 1 ? pick(`${at} one`, 2) * 2 : n + (pick(`${at} off`, 2) ? 1 : -1);
    const put = Number.isInteger(n) && near !== n ? (/[.e]/i.test(digits) ? near.toFixed(1) : String(near)) : String(Number((n * 1.5).toPrecision(6)));
    change('number', at, at + text.length, put + ends);
  };
  let depth = 0;
  for (const { 0: text, index: at, groups } of answer.matchAll(WGSL)) {
    if (groups.remark) continue;
    if (groups.told) {
      // The numbers of such a line, but for one that is a part of a name.
      if (isOwn[lineAt(at)]) for (const one of text.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w])/g)) number(one[0], at + one.index);
      continue;
    }
    if (/^[)\]]$/.test(text)) depth -= 1;
    code.push({ kind: groups.number ? 'number' : groups.name ? 'name' : 'sign', text, at, end: at + text.length, depth, own: isOwn[lineAt(at)] });
    if (/^[([]$/.test(text)) depth += 1;
  }
  const lists = [...answer.matchAll(/\bvar\s*<[^>]*>\s*(\w+)\s*:\s*([^;]+);/g)].map(([, name, type]) => ({ name, type }));
  const locals = [...new Set(code.flatMap(({ text }, i) => (/^(?:let|var)$/.test(text) && code[i + 1]?.kind === 'name' ? [code[i + 1].text] : [])))];
  code.forEach((one, i) => {
    if (!one.own) return;
    const [before, after] = [code[i - 1], code[i + 1]];
    if (one.kind === 'name' && !/^(?:\.|@|let|var|const|fn|>)$/.test(before?.text ?? '')) {
      const list = lists.find(({ name }) => name === one.text);
      for (const { name, type } of lists) if (list && name !== list.name && type === list.type) change('name', one.at, one.end, name);
      const at = locals.indexOf(one.text);
      if (at >= 0 && locals.length > 1) change('name', one.at, one.end, locals.at(at - 1));
    }
    if (!one.depth && /^[;{}]$/.test(before?.text ?? '') && !WGSL_STAND.has(one.text)) {
      const last = code.find((each, j) => j > i && !each.depth && each.text === ';');
      if (last?.own && lineAt(last.at) === lineAt(one.at)) change('left out', one.at, last.end, '');
    }
    const isAfterValue = before && (before.kind === 'sign' ? /^[)\]]$/.test(before.text) : before.text !== 'return');
    if (one.kind === 'number') return number(one.text, one.at);
    for (const [kind, swaps] of Object.entries(WGSL_SWAPS)) if (Object.hasOwn(swaps, one.text) && (kind !== 'sign' || isAfterValue || one.text === '-')) change(kind, one.at, one.end, swaps[one.text]);
    if (before?.text === '.' && /^[xy]$/.test(one.text)) change('seat', one.at, one.end, one.text === 'x' ? 'y' : 'x');
    if (one.text !== '(' || before?.kind !== 'name' || code[i - 2]?.text === 'fn' || code[i - 2]?.text === '@' || EITHER_WAY.has(before.text) || before.text === 'dot' || after?.text === ')') return;
    const all = [[]];
    for (const each of code.slice(i + 1)) {
      if (each.depth === one.depth && each.text === ')') break;
      if (each.depth === one.depth + 1 && each.text === ',') all.push([]);
      else all.at(-1).push(each);
    }
    const textOf = (each) => answer.slice(each[0].at, each.at(-1).end);
    all.slice(1).forEach((other, j) => {
      const first = all[j];
      if (!first.length || !other.length || lineAt(first[0].at) !== lineAt(other.at(-1).at) || textOf(first) === textOf(other)) return;
      change('order', first[0].at, other.at(-1).end, textOf(other) + answer.slice(first.at(-1).end, other[0].at) + textOf(first));
    });
  });
  return found;
}

/** The changes that are tried of a program: at most six, or as many as `most` says, one of each kind in turn, always the same for the same
 *  id and the same texts. */
export function changesOf({ id, start, answer, file = 'main.py' }, most = MOST) {
  const number = (words) => createHash('sha256').update(`${id} ${words}`).digest().readUInt32BE();
  const kinds = new Map();
  for (const one of (file.endsWith('.wgsl') ? allChangesInWgsl : allChanges)(start, answer, (words, below) => number(words) % below)) kinds.set(one.kind, [...(kinds.get(one.kind) ?? []), one]);
  const inTurn = (all, wordsOf) => [...all].sort((one, other) => number(wordsOf(one)) - number(wordsOf(other)));
  const left = inTurn(kinds.keys(), (kind) => kind).map((kind) => inTurn(kinds.get(kind), ({ at }) => `${kind} ${at}`));
  const chosen = [];
  while (chosen.length < most && left.some((all) => all.length)) for (const all of left) if (all.length && chosen.length < most) chosen.push(all.shift());
  return chosen.sort((one, other) => one.at - other.at);
}

/** Tries the changes of every program in Python or WGSL of these parts, and says which were called right, course by course. `ran` runs a file's text
 *  as the check of the courses does, and `factoriesOf` gives the factories a lesson of the factory is tried in: a change is called right
 *  where it is in each. */
export async function weak(parts, only, { ran, factoriesOf, most, say = console.log }) {
  const began = performance.now();
  const courses = new Map();
  for (const { file, workspace, part } of parts) {
    if (!courses.has(workspace.id)) courses.set(workspace.id, { ...workspace, programs: [] });
    for (const lesson of part.lessons.filter((one) => !only || one.id.includes(only))) {
      const given = lesson.hall ? factoriesOf(file).factories.map(({ file: made }) => dataLines(made, lesson.hall)) : [null];
      for (const one of [lesson, ...lesson.steps]) if (/\.(?:py|wgsl)$/.test(one.file) && (one.tests || one.expect) && one.answer && given.length) courses.get(workspace.id).programs.push({ one, given });
    }
  }
  let beyond = 0;
  const isRight = async ({ one, given }, code) => {
    for (const each of given) {
      const ready = prepared(code, one, true, each);
      const { text, said } = ready.there ?? ready;
      const came = said(await ran(one.file, text));
      if (came.beyond) beyond += 1;
      if (!eitherWay((way) => answerOf(one, way), came).right) return false;
    }
    return true;
  };
  const counts = [];
  for (const { id, name, programs } of courses.values()) {
    if (!programs.length) continue;
    const tries = programs.flatMap((program) => changesOf(program.one, most).map((change) => ({ program, change, right: false })));
    let waiting = 0;
    const next = async () => {
      while (waiting < tries.length) {
        const one = tries[waiting++];
        one.right = await isRight(one.program, one.change.code);
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, next));
    const right = tries.filter((one) => one.right);
    for (const { program, change } of right) say(`${program.one.id}, line ${change.line} of its answer, ${change.kind}:\n  - ${change.before}\n  + ${change.after}`);
    counts.push({ says: `${id} | ${name}`, programs: programs.length, tried: tries.length, right: right.length });
  }
  const said = ({ says, programs, tried, right }) => `${says}: ${programs} programs, ${tried} changes tried, ${right} called right`;
  for (const one of counts) say(said(one));
  const sum = (key) => counts.reduce((all, one) => all + one[key], 0);
  say(said({ says: 'All', programs: sum('programs'), tried: sum('tried'), right: sum('right') }));
  if (beyond) say(`${beyond} of the changes in WGSL are more than its reader takes, and were not run.`);
  say(`It took ${((performance.now() - began) / 1000).toFixed(1)} s, ${AT_ONCE} at a time.`);
}
