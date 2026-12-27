// A program as words, with what `#` asks for done: names put in for others, parts left out, and lines numbered anew. Pure.

/** The program cannot be run, in a sentence and with its line. It was found while reading, before anything ran. */
export class Unread extends Error {
  line: number;
  constructor(says: string, line: number) {
    super(says);
    this.line = line;
  }
}
/** What a compiler would take and this does not know. It never reads as a mistake of the learner's. */
export const notYet = (what: string, line: number): never => {
  throw new Unread(`This part of C++ is not run in the page yet: ${what}.`, line);
};

export interface Token { kind: 'name' | 'number' | 'text' | 'letter' | 'sign' | 'end'; text: string; line: number; glued: boolean }
export interface Read { words: Token[]; includes: Set<string> }
type Macro = { takes: string[] | null; put: Token[] };

const WORDS = /\s+|(?<name>[A-Za-z_]\w*(?:::[A-Za-z_]\w*)*)|(?<number>0[xX][\da-fA-F]+(?:'[\da-fA-F]+)*[uUlL]*|(?:\d+(?:'\d+)*\.?(?:\d+(?:'\d+)*)?|\.\d+(?:'\d+)*)(?:[eE][-+]?\d+)?[uUlLfF]*)|(?<text>"(?:[^"\\]|\\.)*")|(?<letter>'(?:[^'\\]|\\.)+')|(?<sign><<<|<<=|\.\.\.|->|\+\+|--|<<|<=|>=|==|!=|&&|\|\||[-+*/%&|^]=|::|[-+*/%&|^~!<>=?:;,.(){}[\]])/y;

function split(text: string, line: number): Token[] {
  const found: Token[] = [];
  let glued = false;
  for (WORDS.lastIndex = 0; WORDS.lastIndex < text.length; ) {
    const at = WORDS.lastIndex, one = WORDS.exec(text);
    if (!one) return notYet(`“${text.slice(at).trim().slice(0, 12)}”`, line);
    const kind = Object.entries(one.groups!).find(([, said]) => said !== undefined)?.[0] as Token['kind'] | undefined;
    // The marks between the digits of a number say nothing.
    if (kind) found.push({ kind, text: kind === 'number' ? one[0].replaceAll("'", '') : one[0], line, glued });
    glued = !!kind;
  }
  return found;
}

export function wordsOf(code: string): Read {
  // Comments go, and every line keeps its place. A mark between two digits begins no letter.
  const plain = code.replace(/\r/g, '').replace(/\b\d(?:'?[\w.])*|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (one) => (one.startsWith('/') ? ` ${one.replace(/[^\n]/g, '')}` : one));
  const macros = new Map<string, Macro>();
  const includes = new Set<string>();
  const kept: boolean[] = [];
  const all: Token[] = [];

  /** Words with every name that was defined put in: `within` are the names being put in already, which are not put in again. */
  const put = (words: Token[], within: string[]): Token[] => {
    const out: Token[] = [];
    for (let i = 0; i < words.length; i++) {
      const one = words[i]!, macro = one.kind === 'name' && !within.includes(one.text) ? macros.get(one.text) : undefined;
      if (one.text === '__LINE__') out.push({ ...one, kind: 'number', text: String(one.line) });
      else if (!macro || (macro.takes && words[i + 1]?.text !== '(')) out.push(one);
      else {
        const given: Token[][] = [];
        if (macro.takes) {
          let depth = 0;
          for (i += 1; ; i++) {
            const word = words[i];
            if (!word) return notYet(`“${one.text}(” that is not closed on its line`, one.line);
            if (word.text === ')' && --depth === 0) break;
            if (word.text === ',' && depth === 1) given.push([]);
            else if (depth) (given.length ? given.at(-1)! : (given.push([]), given[0]!)).push(word);
            if (word.text === '(') depth++;
          }
          if (given.length !== macro.takes.length) throw new Unread(`“${one.text}” takes ${macro.takes.length}, and is given ${given.length}.`, one.line);
        }
        const filled = macro.put.flatMap((word) => {
          const which = macro.takes && word.kind === 'name' ? macro.takes.indexOf(word.text) : -1;
          return which < 0 ? [{ ...word, line: one.line }] : put(given[which]!, within);
        });
        out.push(...put(filled, [...within, one.text]));
      }
    }
    return out;
  };

  const lines = plain.split('\n');
  for (let at = 0, line = 1; at < lines.length; at++, line++) {
    let text = lines[at]!;
    const first = line;
    while (text.endsWith('\\') && at + 1 < lines.length) (text = `${text.slice(0, -1)} ${lines[++at]}`), line++;
    const [, asks, rest = ''] = /^\s*#\s*(\w*)\s*(.*)$/.exec(text) ?? [];
    if (asks === undefined) {
      if (!kept.includes(false)) all.push(...put(split(text, first), []));
    } else if (asks === 'ifdef' || asks === 'ifndef') kept.push(macros.has(rest.trim()) === (asks === 'ifdef'));
    // Inside a part that is left out it is left out whatever it asks, but its #endif is its own.
    else if (asks === 'if' && kept.includes(false)) kept.push(false);
    else if (asks.startsWith('elif')) notYet(`“#${asks}”`, first);
    else if (asks === 'else' && kept.length) kept.push(!kept.pop());
    else if (asks === 'endif' && kept.length) kept.pop();
    else if (kept.includes(false)) continue;
    else if (asks === 'include' && /^<[\w./]+>/.test(rest)) includes.add(/^<([\w./]+)>/.exec(rest)![1]!);
    else if (asks === 'line' && /^\d+\s*$/.test(rest)) line = Number(rest) - 1;
    else if (asks === 'undef') macros.delete(rest.trim());
    else if (asks === 'define' && /^\w+(\([\w\s,]*\)|\s|$)/.test(rest)) {
      const [whole, name, takes] = /^(\w+)(\([\w\s,]*\))?/.exec(rest)!;
      const put = split(rest.slice(whole.length), first);
      if (put.some((one) => one.text === '#')) notYet('“#” inside a “#define”', first);
      macros.set(name!, { takes: takes === undefined ? null : takes.slice(1, -1).split(',').map((one) => one.trim()).filter(Boolean), put });
    } else notYet(`“#${asks} ${rest.trim().slice(0, 30)}”`, first);
  }
  all.push({ kind: 'end', text: 'the end', line: all.at(-1)?.line ?? 1, glued: false });
  return { words: all, includes };
}
