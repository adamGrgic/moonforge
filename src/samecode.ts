// Whether two versions of a step's code are the same code: they differ only in comments, in empty lines and in spaces at a line's end. A
// learner's done mark is kept where they are (updates.ts), so wherever it is not certain they count as different. The app's own languages
// are read by colours.ts, a line at a time. A program is read here, since what it needs is known for certain only from the text as a whole:
// a text between three quotes in Python goes over many lines and may have a # in it, and a regular expression in JavaScript may have a
// quote or a // in it. Pure.

import { languageOf, wordsOf } from './colours.ts';
import { endingOf, LANGUAGES } from './program.ts';
import type { Code } from './tree.ts';

/** A version of a step's code: what kind it is, the name of its file, which says a program's language, and its text. */
export interface Version {
  kind: Code | 'lesson';
  file: string;
  code: string;
}

const DOUBLE = String.raw`"(?:\\[\s\S]|[^"\\\n])*"`;
const SINGLE = String.raw`'(?:\\[\s\S]|[^'\\\n])*'`;
const C_SAID = String.raw`(?<said>\/\/[^\n]*|\/\*[\s\S]*?\*\/)`;
const LOST = String.raw`(?<lost>["'\u0060]|\/\*)`;
const C = String.raw`(?<text>${DOUBLE}|${SINGLE})|${C_SAID}|${LOST}`;
/** How a program's language writes a text and a comment, by what the kit colours it as, read from left to right: `text` is kept letter for
 *  letter, `said` is a comment, and `lost` is a quote or a comment that never ends, after which nothing is certain. */
const READ: Readonly<Record<string, string>> = {
  c: C,
  cpp: C,
  wgsl: C,
  shader: C,
  python: String.raw`(?<text>(?<quotes>"""|''')(?:\\[\s\S]|(?!\k<quotes>)[^\\])*\k<quotes>|${DOUBLE}|${SINGLE})|(?<said>#[^\n]*)|(?<lost>["'])`,
  js: String.raw`(?<text>${DOUBLE}|${SINGLE}|\u0060(?:\\[\s\S]|[^\u0060\\])*\u0060)|${C_SAID}|${LOST}|(?<slash>\/)|(?<round>[()])`,
  // Text between backquotes goes over lines, and a \ in it is a \.
  go: String.raw`(?<text>${DOUBLE}|${SINGLE}|\u0060[^\u0060]*\u0060)|${C_SAID}|${LOST}`,
  // A ' that is not round one letter begins the name of a lifetime.
  rust: String.raw`(?<text>${DOUBLE}|'(?:\\.[^'\n]*|[^'\\\n])')|${C_SAID}|(?<lost>["\u0060]|\/\*)`,
};

/** A regular expression in JavaScript, whole. One with a [ inside [ ] is not read. */
const PATTERN = /\/(?:\\.|\[(?:\\.|[^\]\\[\n])*\]|[^/\\[\n])+\/[a-z]*/y;
const BEFORE_PATTERN = /(?:^|[^\w$.])(?:return|typeof|case|in|of|delete|void|throw|new|do|else|instanceof|await|yield)$/;
const ASKS = /(?:^|[^\w$.])(?:if|while|for|with)$/;
/** A text inside a value that is put into another, whole and with nothing in it that could be read as an end. */
const INSIDE = /(["'])[^"'`{}\\]*\1/y;
/** Whether a text that values are put into (`{…}` in Python, `${…}` in JavaScript) ends where it seems to: a quote inside one of them could
 *  have been read as its end, and then that value is not closed. */
function endsThere(text: string, open: '{' | '${'): boolean {
  let deep = 0;
  for (let at = 0; at < text.length; at += 1) {
    const one = text[at]!;
    if (!deep) {
      // A \ before ${ makes it plain text, and before the { of Python it does not; there a brace is written twice.
      if ((open === '${' && one === '\\') || (open === '{' && text.startsWith('{{', at))) at += 1;
      else if (text.startsWith(open, at)) (deep = 1), (at += open.length - 1);
    } else if (one === '{') deep += 1;
    else if (one === '}') deep -= 1;
    else if (/["'`]/.test(one)) {
      INSIDE.lastIndex = at;
      const inside = INSIDE.exec(text)?.[0];
      if (inside === undefined) return false;
      at += inside.length - 1;
    }
  }
  return deep === 0;
}

/** A program's lines without its comments, each text whole in the line it begins in; null where what is a comment is not certain. */
function programLines(code: string, language: string): string[] | null {
  const reader = new RegExp(READ[language]!, 'g');
  const lines = [''];
  const add = (text: string) => void (lines[lines.length - 1] += text);
  const last = () => lines[lines.length - 1]!;
  /** Of each round bracket that is open, whether it is what an `if` or a loop asks, after which a regular expression may begin. */
  const open: boolean[] = [];
  let asked = false;
  let at = 0;
  const upTo = (end: number) => {
    const [first, ...more] = code.slice(at, end).split('\n');
    add(first!);
    lines.push(...more);
    at = end;
  };
  for (let found = reader.exec(code); found; found = reader.exec(code)) {
    upTo(found.index);
    const [whole] = found;
    const { text, said, lost, slash, round } = found.groups!;
    let end = found.index + whole.length;
    if (lost) return null;
    if (text !== undefined) {
      if (language === 'python' && /[ft]r?$/i.test(last()) && !endsThere(text, '{')) return null;
      if (language === 'js' && text.startsWith('`') && !endsThere(text, '${')) return null;
      // A raw text ends elsewhere than it seems to, and a ' may stand between the digits of a number.
      if ((language === 'c' || language === 'cpp') && (/R$/.test(last()) || (text.startsWith("'") && /[\da-f]$/i.test(last())))) return null;
      if (language === 'rust' && /r#*$/.test(last())) return null;
      add(text);
    } else if (said !== undefined) {
      if (said.startsWith('//') && /\\\s*$/.test(said)) return null;
      if (said.startsWith('/*')) {
        // A comment in a comment ends elsewhere in some languages. In a line for the compiler, where a comment stands means something.
        if (said.slice(2).includes('/*')) return null;
        const rest = code.slice(end);
        const right = /^[ \t]*(\S?)/.exec(rest)![1]!;
        if (last().trimStart().startsWith('#') && (right || said.includes('\n'))) return null;
        if (said.includes('\n')) lines.push('');
        else if (right) {
          const left = last().trimEnd();
          const [had, has] = [last().length > left.length, /^[ \t]/.test(rest)];
          end += /^[ \t]*/.exec(rest)![0].length;
          // Taken out, it leaves the space that was there without it, and never joins what stood on its two sides.
          if (left && !(had && has)) lines[lines.length - 1] = left + (/[()[\]{},;]$/.test(left) || /[()[\]{},;]/.test(right) ? '' : ' ');
        }
      }
    } else if (round) {
      if (round === '(') open.push(ASKS.test(last().trimEnd()));
      else asked = open.pop() ?? false;
      add(round);
    } else if (slash) {
      const had = lines.join('\n').trimEnd();
      const unsure = /(?:\+\+|--|[}/])$/.test(had);
      const divides = had.endsWith(')') ? !asked : /[\w$\]"'`]$/.test(had) && !BEFORE_PATTERN.test(had);
      if (unsure) {
        // It is one or the other, which matters only where a quote or another / comes after it.
        if (/["'`/]/.test(code.slice(end).split('\n', 1)[0]!)) return null;
        add('/');
      } else if (divides) add('/');
      else {
        PATTERN.lastIndex = found.index;
        const pattern = PATTERN.exec(code)?.[0];
        if (pattern === undefined) return null;
        end = found.index + pattern.length;
        add(pattern);
      }
    }
    at = reader.lastIndex = end;
  }
  upTo(code.length);
  return lines;
}

/** The lines of assembly, of a recipe or of what a compiler works in, each without its comment. */
function plainLines(code: string, language: 'assembly' | 'recipe' | 'ir'): string[] | null {
  const lines = code.split('\n').map((line) => {
    const words = wordsOf(language, line);
    // A text that goes on over the line's end.
    if (language === 'ir' && words.some((one) => one.sort === 'text' && !/^c?"[^"]*"$/.test(line.slice(one.from, one.to)))) return null;
    return line.slice(0, words.find((one) => one.sort === 'comment')?.from ?? line.length);
  });
  return lines.every((one) => one !== null) ? lines : null;
}

/** The language a version is read in; null where it is none of those that are known. */
function languageIn({ kind, file }: Version): string | null {
  if (kind !== 'program') return kind;
  const colours = LANGUAGES[endingOf(file)]?.colours;
  return colours === undefined ? null : Object.hasOwn(READ, colours) ? colours : languageOf(colours);
}

/** What of a code is no comment: its lines, less those with nothing in them and the spaces at the end of each; null where that is not certain. */
function codeOnly(code: string, language: string): string[] | null {
  // Some languages end a line at these too, and others do not.
  if (/[\u2028\u2029\u0000]/.test(code)) return null;
  const text = code.replace(/\r\n?/g, '\n');
  const lines = Object.hasOwn(READ, language) ? programLines(text, language) : plainLines(text, language as 'assembly' | 'recipe' | 'ir');
  // A line that goes on with a \ goes on into the next, also where that is empty.
  return lines && lines.map((one) => one.trimEnd()).filter((one, at, all) => one !== '' || (at > 0 && all[at - 1]!.endsWith('\\')));
}

/** Whether two versions of a step's code are the same but for comments, empty lines and spaces at a line's end. Spaces at the start of a
 *  line count, and so does all that is in a text. Where it is not certain, they are different. */
export function sameCode(one: Version, other: Version): boolean {
  if (one.code === other.code) return true;
  const language = languageIn(one);
  if (language === null || language !== languageIn(other)) return false;
  const [a, b] = [codeOnly(one.code, language), codeOnly(other.code, language)];
  return a !== null && b !== null && a.length === b.length && a.every((line, at) => line === b[at]);
}

/** The words that end a line which only stands in until the learner writes their own there, after the language's own sign for a comment. */
export const MARK = 'placeholder: replace this line';
const MARKED = new RegExp(String.raw`[ \t]*(?:#|//|;)[ \t]*${MARK}[ \t]*$`, 'gm');
/** What stands for the mark while a code is read without its comments: a sign no program has. */
const SIGN = '\u0001';
/** The lines of a version without its comments, those that end in the mark with SIGN after them; null where it is not certain. */
function markedLines(one: Version): string[] | null {
  const language = languageIn(one);
  if (language === null || one.code.includes(SIGN)) return null;
  const [lines, bare] = [codeOnly(one.code.replace(/\r\n?/g, '\n').replace(MARKED, SIGN), language), codeOnly(one.code, language)];
  // Words like the mark inside a text are the program's own, and then the two are not one.
  return lines && bare && lines.length === bare.length && lines.every((line, at) => line.replace(SIGN, '') === bare[at]) ? lines : null;
}

/**
 * The lines a newer version of a step's code put a marked placeholder in the place of, each with the line it stood under, where that and
 * comments are all it changed: whatever a learner did there before is as right as it was. None where the marks are the same in both, and
 * null where anything else changed, or where it is not certain.
 */
export function placeholdersPut(was: Version, now: Version): { line: string; under: string }[] | null {
  if (languageIn(was) !== languageIn(now)) return null;
  const [a, b] = [markedLines(was), markedLines(now)];
  if (!a || !b || a.length !== b.length) return null;
  const put: { line: string; under: string }[] = [];
  for (const [at, line] of b.entries()) {
    if (line === a[at]) continue;
    if (!line.endsWith(SIGN)) return null;
    put.push({ line: a[at]!.replace(SIGN, ''), under: (a[at - 1] ?? '').replace(SIGN, '') });
  }
  return put;
}

/** Whether a newer version of a step's code changed nothing but placeholders that the learner has replaced already in what they wrote, so
 *  that it has nothing for them. One is there still where its line stands under the line it stood under: the same words at the end of what
 *  they wrote themselves are theirs. A function on one line is there still wherever it is. */
export function alreadyReplaced(was: Version, now: Version, mine: string): boolean {
  const put = placeholdersPut(was, now);
  const theirs = put?.length ? codeOnly(mine, languageIn(was)!) : null;
  if (!put || !theirs) return false;
  return !put.some(({ line, under }) => theirs.some((one, at) => one === line && (!/^\s+(?!\s|def\b)/.test(line) || theirs[at - 1] === under)));
}
