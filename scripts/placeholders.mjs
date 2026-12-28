// Whether the program a cell begins with says which of its lines only stand in. A function is a learner's to write where it stands in the
// cell's start and, with another body, in its answer. Until it is written its line stands in so that the program runs, and is read as part of
// the lesson unless it says what it is: so it ends in the mark (MARK, src/samecode.ts), as a comment, and never hands back what it was given,
// which reads as a first step. Read as text, for Python alone: nothing here runs it. Pure.
//
//   placeholdersIn(all)   what is `wrong` with the programs of these lessons, each said in a sentence, and what is `warned` of in one line
//   placeholdersOf(one)   the same of one lesson, with how many stand-ins in it have no mark
//   exceptionIn(line)     a line `<!-- as it begins: guard, since the leak has to be seen first -->`, which stands before the cell it is of

import { MARK } from '../src/samecode.ts';

const EXCEPTION = /^<!--\s*as it begins\b:?\s*(.*?)\s*-->$/;
/** The function a line names as one that is to stand as it is, by its name (`Value.neg` in a class), with the reason; null for any other line. */
export function exceptionIn(line) {
  const said = EXCEPTION.exec(line.trim())?.[1];
  if (said === undefined) return null;
  const [, name = said, why = ''] = /^([\w.]+), (.*)$/.exec(said) ?? [];
  return { name, why: why.trim() };
}

/** The statements of a program in Python, each on one line though it was written over several: how deep it stands, its text without its
 *  comments, and the comment that ends it. A text between quotes is kept whole. */
function statementsOf(code) {
  const all = [];
  let [text, said, deep] = ['', '', 0];
  const end = () => {
    if (text.trim()) all.push({ deep: text.search(/\S/), text: text.trim().replace(/\s+/g, ' '), said: said.trim() });
    [text, said] = ['', ''];
  };
  for (const [one] of code.matchAll(/("""|''')(?:\\[\s\S]|(?!\1)[^\\])*\1|"(?:\\[\s\S]|[^"\\\n])*"|'(?:\\[\s\S]|[^'\\\n])*'|#[^\n]*|\\\n|[\s\S]/g)) {
    if (one.startsWith('#')) said = one.slice(1);
    else if (one === '\n' && deep === 0) end();
    else {
      if (/^[([{]$/.test(one)) deep += 1;
      else if (/^[)\]}]$/.test(one)) deep -= 1;
      text += one === '\\\n' ? ' ' : one;
    }
  }
  end();
  return all;
}

/** Where the first `what` outside every bracket and text is; -1 where there is none. */
function outside(text, what) {
  let deep = 0;
  for (const found of text.matchAll(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[\s\S]/g)) {
    if (deep === 0 && found[0] === what) return found.index;
    if (/^[([{]$/.test(found[0])) deep += 1;
    else if (/^[)\]}]$/.test(found[0])) deep -= 1;
  }
  return -1;
}

/** The parts of a text between the commas that stand outside every bracket. */
function partsOf(text) {
  const at = outside(text, ',');
  return at < 0 ? [text.trim()] : [text.slice(0, at).trim(), ...partsOf(text.slice(at + 1))];
}

/** The functions of a program in Python, by where each stands (`Value.neg`): the names of what it is given, and the statements of its body,
 *  without the words it begins with that say what it is for. */
export function functionsOf(code) {
  const all = new Map();
  const statements = statementsOf(code);
  const open = [];
  statements.forEach((one, at) => {
    while (open.length && open.at(-1).deep >= one.deep) open.pop();
    const head = /^(?:async )?(def|class) (\w+)/.exec(one.text);
    if (!head) return;
    const name = [...open.map((each) => each.name), head[2]].join('.');
    open.push({ deep: one.deep, name: head[2] });
    if (head[1] === 'class') return;
    const colon = outside(one.text, ':');
    const round = one.text.indexOf('(');
    const given = partsOf(one.text.slice(round + 1, one.text.slice(0, colon).lastIndexOf(')'))).map((each) => /^\**(\w+)/.exec(each)?.[1]).filter(Boolean);
    const beside = one.text.slice(colon + 1).trim();
    const next = statements.findIndex((each, i) => i > at && each.deep <= one.deep);
    const body = beside ? [{ text: beside, said: one.said }] : statements.slice(at + 1, next < 0 ? undefined : next);
    all.set(name, { given, body: /^[rRuU]?["']/.test(body[0]?.text ?? '') ? body.slice(1) : body });
  });
  return all;
}

/** What a body of one statement does without having been written: hands back what it was `given`, or a `fixed` value, or nothing at all. */
function standsIn({ given, body }) {
  if (body.length !== 1) return null;
  const { text } = body[0];
  if (text === 'pass' || text === '...' || text === 'return') return 'fixed';
  const value = /^return (.+)$/.exec(text)?.[1].replace(/^\((.*)\)$/, '$1');
  if (value === undefined) return null;
  const parts = partsOf(value).filter(Boolean);
  if (parts.length && parts.every((one) => given.includes(one))) return 'given';
  const bare = value.replace(/[rbf]?("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')/gi, '').replace(/\b(?:None|True|False|\d[\w.]*)\b/g, '');
  return /[A-Za-z_]/.test(bare) ? null : 'fixed';
}

/** The functions of a cell that are to be written and are not, each with what stands in it and whether its line says so. */
export function unwrittenIn(start, answer) {
  const theirs = functionsOf(answer);
  const words = ({ body }) => body.map((one) => one.text).join('\n');
  return [...functionsOf(start)].flatMap(([name, one]) => {
    const stands = theirs.has(name) && words(theirs.get(name)) !== words(one) ? standsIn(one) : null;
    return stands ? [{ name, stands, line: one.body[0].text, marked: one.body[0].said === MARK }] : [];
  });
}

/** What is wrong with the placeholders of a lesson's programs, each said in a sentence, and how many of them have no mark. */
export function placeholdersOf(lesson) {
  const wrong = [];
  let unmarked = 0;
  for (const cell of [lesson, ...(lesson.steps ?? [])]) {
    if (!cell.file?.endsWith('.py')) continue;
    const start = cell.own ?? cell.start;
    const begins = cell.begins ?? [];
    const has = functionsOf(start);
    for (const { name, why } of begins) {
      if (!has.has(name)) wrong.push(`${cell.file} says "as it begins: ${name}", and its start has no function of that name`);
      else if (!why) wrong.push(`${cell.file} says "as it begins: ${name}" and not why: write the reason after it, "${name}, since …"`);
    }
    const all = unwrittenIn(start, cell.answer ?? '').filter(({ name }) => !begins.some((one) => one.name === name));
    for (const { name, line } of all.filter(({ stands }) => stands === 'given'))
      wrong.push(`${cell.file} begins with ${name} handing back what it was given, "${line}", which reads as part of the lesson: hand back a fixed value of its kind, and end the line in "# ${MARK}"`);
    const bare = all.filter(({ marked, stands }) => !marked && stands === 'fixed');
    if (start.includes(MARK)) for (const { name, line } of bare) wrong.push(`${cell.file} marks one placeholder and not that of ${name}, "${line}": end it in "# ${MARK}" too`);
    unmarked += bare.length;
  }
  return { wrong, unmarked };
}

/** The same of all these lessons, each sentence with its lesson's id, and the stand-ins that have no mark counted in one line. */
export function placeholdersIn(lessons) {
  const all = lessons.map((one) => [one.id, placeholdersOf(one)]);
  const unmarked = all.reduce((sum, [, one]) => sum + one.unmarked, 0);
  return {
    wrong: all.flatMap(([id, one]) => one.wrong.map((says) => `${id}: ${says}`)),
    warned: unmarked ? [`${unmarked === 1 ? 'one function that is to be written begins' : `${unmarked} functions that are to be written begin`} with a fixed value or with nothing, and no word that it only stands in: end such a line in "# ${MARK}"`] : [],
  };
}
