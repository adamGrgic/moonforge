// A program in an ordinary language, as a file of a project: which language its name says, how its answer is looked at, and how what it
// prints is read. Most of what it prints is words. A line that begins with one of these marks is drawn instead: `@line` and `@dot` put a
// point in a chart, `@bars` and `@grid` are one picture of a row or a table of numbers, and several of one name are gone through like the
// steps of a run; one too large to draw is told in a sentence among the words, and its numbers are not shown. `@step` is a line of the
// program and the values after it. `@ok` and `@no` say how a check went, and `@result` hands over what it counted (src/hall/measured.ts).
// `@checks` stands between what the program printed and what its checks do, and is never shown: a picture the program drew ends there.
// `@checked` stands after the last check, and is never shown either: with no such line, not every check was looked at.
// Any language can print them, so nothing has to be brought in. Pure.

import type { Answer, ProgramLab } from './labs.ts';
import { unlike } from './runlines.ts';

export interface Language {
  /** What whoever runs it knows it by. */
  id: string;
  name: string;
  /** What the kit colours it as, or the app itself where `colours.ts` knows it. */
  colours: string;
}
const C = { id: 'c', name: 'C', colours: 'c' };
/** By the ending of a file's name. */
export const LANGUAGES: Readonly<Record<string, Language>> = {
  py: { id: 'python', name: 'Python', colours: 'python' },
  js: { id: 'javascript', name: 'JavaScript', colours: 'js' },
  c: C,
  cpp: { id: 'cpp', name: 'C++', colours: 'cpp' },
  rs: { id: 'rust', name: 'Rust', colours: 'rust' },
  go: { id: 'go', name: 'Go', colours: 'go' },
  wgsl: { id: 'wgsl', name: 'WGSL', colours: 'wgsl' },
};
/** A language a course brings, by the ending of its files. One that is here already stays as it is. */
export const speak = (ending: string, language: Language): void => void ((LANGUAGES as Record<string, Language>)[ending] ??= language);
export const endingOf = (name: string): string => /\.([a-z]+)$/.exec(name.toLowerCase())?.[1] ?? '';
export const languageNamed = (name: string): Language => LANGUAGES[endingOf(name)] ?? LANGUAGES['py']!;
/** The ending of a language named at the head of a block: `python`, `py` or `c++`. */
export const endingFor = (lang: string): string | null => {
  const said = lang.toLowerCase();
  const also: Record<string, string> = { 'c++': 'cpp', cxx: 'cpp', python3: 'py', node: 'js', golang: 'go' };
  return (Object.hasOwn(also, said) ? also[said]! : null) ?? (Object.hasOwn(LANGUAGES, said) ? said : (Object.entries(LANGUAGES).find(([, one]) => one.id === said)?.[0] ?? null));
};

/** What came of a run, as whoever ran it said. */
export interface Came {
  /** Where it got to: `build` where it could not be built. */
  stage: string;
  output: string;
  errors: string;
  exit: number | null;
  ms: number;
  built_ms?: number | null;
  /** Why it was stopped, where it was. */
  stopped: string | null;
  /** More was printed than is kept. */
  cut?: boolean;
  gpu?: string | null;
  /** What did it where its own language could not be run here, in words: `on the processor, which stands in for …`. */
  stood?: string;
  /** What ran it and where; none in a run kept from before this was said. */
  by?: By;
  /** What is to be known of what ran it, each in a sentence or two. A run that is kept has only those that were said with no run before it. */
  notes?: string[];
  /** Of a check: in what the program was not run as its lesson runs it, in a sentence with the line to look at (runlines.ts). */
  unlike?: string;
}
/** What ran a program: its name, with its version where it has one, and where it ran: in the page, on the graphics card, or on the computer
 *  by a tool that is installed there. */
export interface By {
  name: string;
  where: 'page' | 'card' | 'machine';
  /** On the computer with no wall round it, as whoever is here said it may. */
  open?: true;
}
/** Why a run was stopped where somebody stopped it, by Stop or by the act. */
export const STOPPED = 'It was stopped before it ended.';
/** Why a run ended where the browser took away what it ran in. It says so to nobody, so the page has it from the silence, and says no more
 *  than is likely. The second is said of each where several ran there. */
export const GONE = 'The browser ended it, most likely for the memory it took.';
export const GONE_TOO = 'The browser ended all that ran in the page, most likely for the memory one of them took.';
/** Why a run was stopped where its time was over. With `isSilent`, what it ran in did not answer then either, which has two likely reasons. */
export const lateSaid = (seconds: number, isSilent = false): string =>
  `It ran longer than ${seconds} ${seconds === 1 ? 'second' : 'seconds'}${isSilent ? ', and what it ran in no longer answered: it may have taken more memory than the browser gives' : ''}.`;
/** How what runs a program on the computer says that its time was over: with the seconds, and then in words for whoever set the limit. */
const TIME_OVER = /^Stopped after (\d+(?:\.\d+)?) seconds?: that is the most\b/;
/** What came of a run, with a time that was over said as the page says it (`lateSaid`), wherever it ran. A stop for any other reason keeps
 *  the words it came with. */
export function timeSaid(came: Came): Came {
  const seconds = TIME_OVER.exec(came.stopped ?? '')?.[1];
  return seconds === undefined ? came : { ...came, stopped: lateSaid(Number(seconds)) };
}
/** Why a run was stopped, as it goes on after `Stopped after 10.0 s.`: nothing where that says it all, by its time or by a hand. */
export const stopSaid = ({ stopped }: Pick<Came, 'stopped'>): string => (!stopped || stopped === STOPPED || /^It ran longer than [\d.]+ seconds?\.$/.test(stopped) ? '' : ` ${stopped}`);

/** Where a program ran and what ran it, as the line over its output goes on: `, in the page, by …`. */
export function placeSaid({ by, gpu, stood }: Pick<Came, 'by' | 'gpu' | 'stood'>): string {
  // One kept from before is shown as it was.
  if (!by) return gpu ? `, on ${gpu}` : stood ? `, ${stood}` : '';
  // A card that does not say its name is called just that.
  if (by.where === 'card') return `, on your graphics card${gpu && gpu !== 'the graphics card' ? ` (${gpu})` : ''}`;
  const place = by.where === 'page' ? 'in the page' : `on this computer, ${by.open ? 'with no wall' : 'behind a wall'}`;
  return `, ${place}, ${stood ?? `by ${by.name}`}`;
}

/** Whether what runs a language in the page met a part of it that it does not know, which need be no mistake of the program's. It says so in
 *  these words, whether it met it as it read the program or as it ran. */
export const isUnknown = ({ by, errors, exit }: Pick<Came, 'by' | 'errors' | 'exit'>): boolean => by?.where === 'page' && exit !== 0 && /\bnot run in the page yet\b/.test(errors);

/** The lines of a program that what came of it says are wrong, each once and with why, for the code to mark: `line 3: error: …`, as what runs a
 *  program in the page says it. A mistake found past the program's end, in what checks it, is marked at its last line. */
export function wrongLines({ errors, exit }: Pick<Came, 'errors' | 'exit'>, code: string): { line: number; says: string }[] {
  if (exit === 0) return [];
  const last = code.trimEnd().split('\n').length;
  const found = new Map<number, string>();
  for (const [, n, says] of errors.matchAll(/^line (\d+)(?:, letter \d+)?: (?:error: )?(.+)$/gm)) {
    const line = Math.max(1, Math.min(last, Number(n)));
    if (!found.has(line)) found.set(line, says!);
  }
  return [...found].map(([line, says]) => ({ line, says }));
}

/** The most letters of what was printed that are drawn at once: more would hold the page up. */
export const MOST_SEEN = 60_000;
/** What is drawn of a text that was printed: all of it, or its beginning up to a whole line, and then how many letters there are in all. */
export function seenOf(text: string): { text: string; of: number | null } {
  if (text.length <= MOST_SEEN) return { text, of: null };
  const at = text.lastIndexOf('\n', MOST_SEEN);
  return { text: text.slice(0, at > 0 ? at : MOST_SEEN), of: text.length };
}

/** How a language whose own tool is not on this computer is run by another that is: a few words swapped, and what they stand for put
 *  before it. It comes with the course that needs it. */
export interface Stand {
  /** The ending of the language that does it. */
  as: string;
  says: string;
  swap: (readonly [string, string])[];
  before: string;
  /** What follows the program. Then it stands between the two as words that are read, and not as code of that language. */
  after?: string;
  /** What is otherwise where the page runs the language that does it: then it goes first there, also where the language's own tool is on the
   *  computer. One with none is run on the computer alone. */
  page?: { says: string; after?: string };
}
/** A stand-in as the page runs it; null where it is none of the page's. */
export const inPageOf = ({ page, ...stand }: Stand): Stand | null => (page ? { ...stand, ...page } : null);
/** The program as its stand-in takes it. The lines keep their numbers in what a compiler says of them. */
export function stoodIn(code: string, name: string, { swap, before, after }: Stand): string {
  const swapped = swap.reduce((now, [find, put]) => now.replace(new RegExp(find, 'gm'), put), code);
  return after === undefined ? `${before.trimEnd()}\n#line 1 "${name}"\n${swapped}` : `${before.trimEnd()}\n${swapped}\n${after}`;
}

export interface Chart {
  kind: 'chart';
  name: string;
  /** Drawn as points where any of it is one, else as lines. */
  dots: boolean;
  series: { name: string; points: [number, number][] }[];
}
export interface Frames {
  kind: 'bars' | 'grid';
  name: string;
  frames: { rows: number[][]; marked: number[] }[];
}
/** What a program stands at, step by step: the line that was done, and every value there was after it. */
export interface Steps {
  kind: 'steps';
  name: string;
  frames: { line: number; says: string; values: Readonly<Record<string, string>> }[];
}
export type Drawing = Chart | Frames | Steps;
export interface Case {
  ok: boolean;
  says: string;
}
export interface Read {
  words: string;
  drawings: Drawing[];
  cases: Case[];
  /** What stands after each `@result`, as it was printed: whether it is a result is for whoever takes one to say. */
  results: string[];
}

/** More than can be seen apart, and as much as is drawn without a wait. */
const MOST_POINTS = 4000;
const MOST_FRAMES = 600;
const LARGEST = 128;
const MOST_ACROSS = 512;
const isRow = (one: unknown): one is number[] => Array.isArray(one) && one.length > 0 && one.every((n) => typeof n === 'number' && Number.isFinite(n));
/** Why a picture that is written right is not drawn: it is larger than is drawn, and by how much. Null where it can be. */
function tooLarge(kind: Frames['kind'], name: string, rows: readonly number[][]): string | null {
  // Not Math.max(...), which breaks on a table of very many rows.
  const across = rows.reduce((most, row) => Math.max(most, row.length), 0);
  if (rows.length <= LARGEST && across <= MOST_ACROSS) return null;
  const [down, wide] = [rows.length, across].map((n) => n.toLocaleString('en'));
  if (kind === 'bars') return `A row of ${wide} bars, "${name}", is too long to draw. The most is ${MOST_ACROSS}.`;
  return `A grid "${name}" of ${down} ${rows.length === 1 ? 'row' : 'rows'} by ${wide} is too large to draw. The most is ${LARGEST} rows by ${MOST_ACROSS}.`;
}

/** Where the checks begin, as `joined` has it printed. It is at the end of a line of words where the program did not end its last. */
const BEGIN = /@checks(?:\r?\n|$)/;
/** Where every check was looked at, as `joined` has it printed after the last: a line of its own, or the end of one that was not ended. */
const END = /@checked\r?$/;
/** What a check says or hands over. Its line is whole, whatever its sentence holds. */
const isCheck = (line: string): boolean => /^@(?:ok|no|result)\b/.test(line);

/** A line printed once the checks have begun, as two where a check speaks after other text: what a check calls may print with no line end, and
 *  the check would be taken for words and not be counted. */
function apart(line: string): string[] {
  const at = isCheck(line) ? 0 : line.search(/@(?:ok|no|result) /);
  return at > 0 ? [line.slice(0, at), line.slice(at)] : [line];
}

/** The lines that were printed, without the two marks: at which of them the checks begin, Infinity where no mark says so, and whether the
 *  checks came to their end. */
function parted(output: string): { lines: string[]; checksAt: number; isWhole: boolean } {
  const begin = BEGIN.exec(output);
  const lines = output.slice(0, begin?.index).split('\n');
  if (!begin) return { lines, checksAt: Infinity, isWhole: false };
  // A mark is taken out whole where it is a line of its own. After other text its line end stays, and that text is a line.
  if (lines.at(-1) === '') lines.pop();
  const checksAt = lines.length;
  let isWhole = false;
  // Not push(...), which breaks on very many lines.
  for (const line of output.slice(begin.index + begin[0].length).split('\n')) {
    for (const one of apart(line)) {
      const isEnd = !isCheck(one) && END.test(one);
      isWhole ||= isEnd;
      const said = isEnd ? one.replace(END, '') : one;
      if (said || !isEnd) lines.push(said);
    }
  }
  return { lines, checksAt, isWhole };
}

/** What was printed, read. The checks call the program with lists of their own, so once they begin, a picture the program printed gets
 *  nothing more: what is seen is what the program drew, as after Run. Output with no such line, as of a run kept from before, is read as one.
 *  Where it was `cut`, a last line with no end that begins as a mark does is a piece of one, or of a picture, and is left out of the words. */
export function readOutput(output: string, cut = false): Read {
  const { lines, checksAt } = parted(output);
  const end = cut ? output.slice(output.lastIndexOf('\n') + 1) : '';
  const piece = end.startsWith('@') ? end : null;
  /** The pictures the program itself printed, drawn or too large, once its checks have begun. */
  let own: ReadonlySet<string> = new Set();
  const words: string[] = [];
  const cases: Case[] = [];
  const results: string[] = [];
  const drawings = new Map<string, Drawing>();
  /** The pictures that were said to be too large. */
  const told = new Set<string>();
  for (const [at, line] of lines.entries()) {
    if (at === checksAt) own = new Set([...drawings.keys(), ...told]);
    const [, mark, rest = ''] = /^@(ok|no|result|line|dot|bars|grid|step)\b[ \t]*(.*)$/.exec(line) ?? [];
    if (mark === 'ok' || mark === 'no') {
      cases.push({ ok: mark === 'ok', says: rest.trim() });
      continue;
    }
    if (mark === 'result') {
      results.push(rest.trim());
      continue;
    }
    if (mark === 'line' || mark === 'dot') {
      const said = /^(\S+)\s+(\S+)\s+(\S+)\s*$/.exec(rest);
      const [x, y] = [Number(said?.[2]), Number(said?.[3])];
      if (said && Number.isFinite(x) && Number.isFinite(y)) {
        const [name, of = name] = said[1]!.split('/', 2) as [string, string?];
        if (own.has(`chart ${name}`)) continue;
        const had = drawings.get(`chart ${name}`);
        const chart: Chart = had?.kind === 'chart' ? had : { kind: 'chart', name, dots: false, series: [] };
        drawings.set(`chart ${name}`, chart);
        chart.dots ||= mark === 'dot';
        let series = chart.series.find((one) => one.name === of);
        if (!series) chart.series.push((series = { name: of!, points: [] }));
        if (series.points.length < MOST_POINTS) series.points.push([x, y]);
        continue;
      }
    }
    if (mark === 'bars' || mark === 'grid') {
      const said = /^(\S+)\s+(\[.*\])((?:\s+\d+)*)\s*$/.exec(rest);
      let rows: unknown = null;
      try {
        const numbers = JSON.parse(said?.[2] ?? '') as unknown;
        rows = mark === 'bars' ? [numbers] : numbers;
      } catch {
        /* it is words after all */
      }
      if (said && Array.isArray(rows) && rows.length > 0 && rows.every(isRow)) {
        const key = `${mark} ${said[1]}`;
        if (own.has(key)) continue;
        const large = tooLarge(mark, said[1]!, rows);
        if (large !== null) {
          // Once for each name: a loop may print a hundred of them.
          if (!told.has(key)) words.push(large);
          told.add(key);
          continue;
        }
        const had = drawings.get(key);
        const all: Frames = had && (had.kind === 'bars' || had.kind === 'grid') ? had : { kind: mark, name: said[1]!, frames: [] };
        drawings.set(key, all);
        if (all.frames.length < MOST_FRAMES) all.frames.push({ rows, marked: (said[3] ?? '').split(/\s+/).filter(Boolean).map(Number) });
        continue;
      }
    }
    if (mark === 'step') {
      const said = /^(\d+)\s+(\{.*\})\s*(.*)$/.exec(rest);
      let values: unknown = null;
      try {
        values = JSON.parse(said?.[2] ?? '');
      } catch {
        /* it is words after all */
      }
      if (said && values && typeof values === 'object') {
        if (own.has('steps')) continue;
        const had = drawings.get('steps');
        const all: Steps = had?.kind === 'steps' ? had : { kind: 'steps', name: 'steps', frames: [] };
        drawings.set('steps', all);
        if (all.frames.length < MOST_FRAMES) all.frames.push({ line: Number(said[1]), says: said[3]!, values: Object.fromEntries(Object.entries(values).map(([name, one]) => [name, String(one)])) });
        continue;
      }
    }
    if (line !== piece || at !== lines.length - 1) words.push(line);
  }
  return { words: words.join('\n').replace(/\n+$/, ''), drawings: [...drawings.values()], cases, results };
}

/** A chart of lines as the kit takes it: a label for every x there is, and a gap where a line has no value there. */
export function linesOf(chart: Chart): { labels: string[]; series: { name: string; values: (number | null)[] }[] } {
  const all = [...new Set(chart.series.flatMap((one) => one.points.map(([x]) => x)))].sort((a, b) => a - b);
  const said = (x: number) => String(Number(x.toPrecision(6)));
  return {
    labels: all.map(said),
    series: chart.series.map(({ name, points }) => {
      const at = new Map(points);
      return { name, values: all.map((x) => at.get(x) ?? null) };
    }),
  };
}

/** How many steps there are to go through: those of the longest picture after its first. */
export const stepsOf = (drawings: readonly Drawing[]): number => Math.max(0, ...drawings.map((one) => (one.kind === 'chart' ? 0 : one.frames.length - 1)));

/** What the checks of a Python lesson are written with. It catches what goes wrong, so that one that breaks does not hide the rest.
 *  A number is held to a millionth only where the one wanted is finite: a millionth of an endless one is endless, and takes any.
 *  One written with no wanted value wants True, and where it is not so says only "Not yet.": the learner wrote no True or False. Its
 *  default is an object of its own, so that a True written out is told apart and says what it gave, and no name is added.
 *  It speaks by Python's own `print`, as the marks do: what is called `print` may be the learner's, or be silent for a while, and a check
 *  nobody hears would be taken for none. Each line is handed over at once, as the two marks are: where nobody watches, Python keeps what it
 *  prints until there is enough of it, and a program that is ended for its time would lose it, and with it how far its checks came. */
const PYTHON = `
def check(says, got, want=object()):
    named = want is not check.__defaults__[0]
    want = want if named else True
    try:
        got = got() if callable(got) else got
        near = isinstance(want, float) and abs(want) < float('inf') and isinstance(got, (int, float)) and abs(got - want) <= 1e-6 * max(1.0, abs(want))
    except Exception as wrong:
        __import__("builtins").print(f"@no {says}: {type(wrong).__name__}: {wrong}".replace("\\n", " ")[:400], flush=True)
        return
    __import__("builtins").print((f"@ok {says}" if near or got == want else f"@no {says}. It gave {got!r}, and should give {want!r}" if named else f"@no {says}. Not yet.").replace("\\n", " ")[:400], flush=True)
`;
/** The same for a JavaScript lesson: check('what it says', () => f(1), 2). Numbers are held to a millionth where the one wanted is
 *  finite, also inside a list or an object; an endless one only by itself. It uses the language's own alone, so that it runs wherever
 *  the lesson does. A value is said as JSON says it, but for Infinity, -Infinity and NaN, which JSON says as null: they are said as
 *  themselves, marked on the way by a run of ~ that is nowhere in what JSON says, so that no string can pass for one. One written with
 *  no wanted value (or undefined, as the language takes it) wants true, and where it is not so says only "Not yet.". It speaks by the
 *  `console.log` there was as the checks began (`check.say`), and so does the mark after them: a check may silence it and not give it back. */
const JAVASCRIPT = `
function check(says, got, want = true) {
  const named = arguments.length > 2 && arguments[2] !== undefined;
  const same = (one, other) =>
    typeof one === 'number' && typeof other === 'number'
      ? one === other || (Number.isFinite(other) && Math.abs(one - other) <= 1e-6 * Math.max(1, Math.abs(other)))
      : one !== null && other !== null && typeof one === 'object' && typeof other === 'object'
        ? Array.isArray(one) === Array.isArray(other) && Object.keys(one).length === Object.keys(other).length && Object.keys(other).every((key) => Object.keys(one).includes(key) && same(one[key], other[key]))
        : one === other;
  const shown = (one) => {
    try {
      const plain = JSON.stringify(one);
      if (plain === undefined) return String(one);
      let mark = '~';
      while (plain.includes(mark)) mark += '~';
      let text = JSON.stringify(one, (key, value) => (typeof value === 'number' && !Number.isFinite(value) ? mark + value + mark : value));
      for (const endless of ['Infinity', '-Infinity', 'NaN']) text = text.split('"' + mark + endless + mark + '"').join(endless);
      return text;
    } catch {
      return String(one);
    }
  };
  const say = (line) => (check.say ?? console.log)(line.replace(/\\n/g, ' ').slice(0, 400));
  try {
    if (typeof got === 'function') got = got();
  } catch (wrong) {
    return say('@no ' + says + ': ' + ((wrong && wrong.name) || 'Error') + ': ' + ((wrong && wrong.message) || wrong));
  }
  say(same(got, want) ? '@ok ' + says : named ? '@no ' + says + '. It gave ' + shown(got) + ', and should give ' + shown(want) : '@no ' + says + '. Not yet.');
}
`;
/** How what is printed for a picture begins, for both languages. While the checks run it is not printed at all: they may call what draws a
 *  thousand times, nobody is shown those pictures, and on the computer they filled what is kept, so that the checks after them were lost. */
const PICTURE = '@(?:line|dot|bars|grid|step)\\b';
/** Python's own `print` from then on. It is run apart, with names of its own, for the learner may have called anything `str` or `re`. What is
 *  printed to a file is let be. Nothing is put back: every program has a Python to itself, on the computer and in the page. */
const QUIET = `
import builtins, re
def quiet(own, draws):
    def print(*all, **how):
        if not (all and isinstance(all[0], str) and draws(all[0]) and not how.get("file")):
            own(*all, **how)
    return print
builtins.print = quiet(builtins.print, re.compile(r"${PICTURE}").match)
`;
/** `check`, and then the line that says where the checks begin (`BEGIN`), and lets no picture be printed after it. It stands after `check`,
 *  and not right after the program: of a program that is not whole Python shows the line that comes next. It takes the place of an empty
 *  line, so the lines of the checks keep their numbers. Python's own `print` does it, for what the learner called `print` is theirs. */
const CHECKS: Readonly<Record<string, string>> = {
  py: `${PYTHON}__import__("builtins").print("@checks", flush=True); __import__("builtins").exec(${JSON.stringify(QUIET)}, {})`,
  js: `${JAVASCRIPT}check.say = console.log.bind(console); check.say('@checks'); console.log = (...all) => { if (typeof all[0] !== 'string' || !/^${PICTURE}/.test(all[0])) check.say(...all); };`,
};
/** The line that says every check was looked at (`END`), after the last of them, by what the checks themselves speak by. */
const CHECKED: Readonly<Record<string, string>> = { py: '__import__("builtins").print("@checked", flush=True)\n', js: "check.say('@checked');\n" };
/** What the tests of a lesson of the factory hand their counts over with, beside `check`: _result(bad=100, missed=12, good=300, stopped=31).
 *  It asks for `json` itself, for what the learner called `json` is theirs, and its own name is one a learner is not likely to use. What
 *  JSON cannot say is said in Python's words, so that a right answer never breaks on it. */
const HANDS_OVER = `def _result(**counts):
    print("@result " + __import__("json").dumps(counts, default=repr))
`;
/** Where `main` begins in a program in C or C++, and what stands before the `{` of its body. */
const MAIN = /\b(?:int|auto)\s+main\s*\([^)]*\)[^{;]*\{/;
/** The last line of tests that stand before `main`: what follows its `{` is done as `main` begins. */
const AS_MAIN_BEGINS = /(?:^|\n)int main\(\) \{([^\n]*)$/;
/** The program with its tests right before its `main`, and what is done as that begins put in after its `{`: a check that has something done on
 *  a graphics card has to do it while `main` runs, neither before nor after. The lines of what was written keep their numbers. What looks
 *  like a `main` in a comment or a text is none, and a program with no `main` stays as it is. */
function beforeMain(code: string, tests: string, does: string): string {
  const bare = code.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"/g, (one) => one.replace(/[^\n]/g, ' '));
  const at = MAIN.exec(bare);
  if (!at) return code;
  const inside = at.index + at[0].length;
  return `${code.slice(0, at.index)}\n${tests}\n#line ${code.slice(0, at.index).split('\n').length}\n${code.slice(at.index, inside)}${does}${code.slice(inside)}`;
}
/** The program with what looks at its answer after it: the lines of what was written keep their numbers. Tests in C or C++ whose last line
 *  begins `main` stand before the program's own (`beforeMain`). */
export function joined(code: string, { file, tests }: Pick<ProgramLab, 'file' | 'tests'>): string {
  if (!tests) return code;
  const begins = AS_MAIN_BEGINS.exec(tests.trimEnd());
  if (begins) return beforeMain(code, tests.slice(0, begins.index), begins[1]!);
  return `${code.trimEnd()}\n\n${CHECKS[endingOf(file)] ?? ''}\n${tests.trimEnd()}\n${CHECKED[endingOf(file)] ?? ''}`;
}

/** The most bytes a program may be as it is sent, whole: what runs it refuses a larger one. */
export const MOST_SENT = 262_144;

/** What a lesson's program is given to work on, as two whole lines of Python: `first` stands before the program, and `second` among its
 *  tests, which only Check runs (src/hall/data.ts). */
export interface Given {
  first: string;
  second: string;
}
/** A program as it is sent to be run, and what came of it with its lines as whoever wrote it sees them. */
export interface Prepared {
  text: string;
  said(came: Came): Came;
  /** The same for the computer's own Python, where that is sent something else than the page's. */
  there?: Prepared;
}
/** Has Python hand over what it prints line by line, as the page's does by itself (runners/python/python.mjs): where nobody watches it keeps
 *  what is printed until there is enough of it, and a program that is ended loses that. Every line costs a little, so after 65,536 of them
 *  it is as it was before. A line is a byte at least, and no more than the first 65,536 bytes are kept, so nothing that is shown is lost.
 *  The lines are counted by the steps there are to take as each is handed over, and by nothing written in Python: that would be one call
 *  more within `print`, and a program that calls itself without end would break at another line. */
const BY_LINE = `
from functools import partial
from itertools import chain, repeat
from operator import methodcaller
from sys import stdout
flush = stdout.buffer.flush
steps = chain(repeat(flush, 65536), [partial(stdout.reconfigure, line_buffering=False)], repeat(flush))
stdout.buffer.flush = map(methodcaller("__call__"), steps).__next__
stdout.reconfigure(line_buffering=True)
`;
/** The same as one line, which stands before the program, so that nothing the learner names is in its way. It leaves no name behind. */
const HANDED = `from builtins import exec as _handed; _handed(${JSON.stringify(BY_LINE)}, {}); del _handed`;
/** A program that asks Python for its own lines or its own words, or that has to begin with its own first line. One more line before it would
 *  change what it prints, or break it, so it is sent as it is. */
const ASKS_ITSELF = /^\uFEFF|__(?:future|doc|file)__|lineno|^\s*(?:import|from)\b.*\b(?:cProfile|dis|doctest|inspect|linecache|logging|profile|trace|traceback)\b/m;
/** A program made ready for Run, for Check and for the check of the courses, so that the three cannot differ: with what looks at its answer
 *  after it where it is `checked`, and with what its lesson works on where that is `given`, and then with `_result` beside `check`. The
 *  second line stands after the checks' own code, and not right after the program: of a program that is not whole Python shows the line
 *  that comes next. For Python on the computer HANDED stands before it too, on the line of what is given where there is one. Where the
 *  lines of a checked program that say what it is run with are not the lesson's, what came of it says so (`answerOf`). */
export function prepared(code: string, lab: Pick<ProgramLab, 'file' | 'tests'> & Partial<Pick<ProgramLab, 'start' | 'on'>>, checked: boolean, given: Given | null = null): Prepared {
  const other = checked ? unlike(endingOf(lab.file), lab.start ?? '', code, lab.on) : null;
  // No language with such lines is handed over line by line, or is given anything to work on.
  if (other !== null) return { text: joined(code, lab), said: (came) => ({ ...came, unlike: other }) };
  const whole = checked ? joined(code, given && lab.tests ? { ...lab, tests: `${HANDS_OVER}\n${given.second}\n${lab.tests}` } : lab) : code;
  const isHanded = languageNamed(lab.file).id === 'python' && !ASKS_ITSELF.test(code);
  if (!given) {
    // What it printed is let be: a program that prints lines of its own code itself asks for them, and is not sent so.
    const said = (came: Came): Came => ({ ...came, errors: linesTheirs(came.errors, Infinity, { first: HANDED, second: HANDED }) });
    return { text: whole, said: (came) => came, ...(isHanded ? { there: { text: `${HANDED}\n${whole}`, said } } : {}) };
  }
  const after = (first: string): Prepared => {
    const theirs = (text: string) => linesTheirs(text, code.trimEnd().split('\n').length, { ...given, first });
    return { text: `${first}\n${whole}`, said: (came) => ({ ...came, output: theirs(came.output), errors: theirs(came.errors) }) };
  };
  return { ...after(given.first), ...(isHanded ? { there: after(`${HANDED}; ${given.first}`) } : {}) };
}

/** The files Python names that are its own: under its library, or nowhere, as `<frozen os>` is. */
const LIBRARY = /^<|[\\/]lib(?:64)?[\\/]python|[\\/]Lib[\\/]/;
/** What Python said, with every line of the learner's program by the number it has on their page, one less than where it ran: in a place it
 *  names, in a warning, and in the words of an error of syntax. A line of what was given is never shown. `last` is the learner's last. */
function linesTheirs(text: string, last: number, { first, second }: Given): string {
  // The first place that is the program's own, however the runner calls its file.
  const program = /^[\s|+-]*File "([^"\n]+)", line \d+(?:, in <module>)?$/m.exec(text)?.[1];
  const isTheirs = (file: string) => file === program || !LIBRARY.test(file);
  const back = (n: string) => Math.max(1, Number(n) - 1);
  const heads = [first, second].map((line) => line.slice(0, line.indexOf('(')));
  const out: string[] = [];
  let [theirs, hidden] = [false, false];
  for (const line of text.split('\n')) {
    // Where a line of what was given is left out, the marks under it are too.
    if (hidden && /^[\s|]*[\^~]+\s*$/.test(line)) continue;
    hidden = heads.some((head) => line.replace(/^[\s|]+/, '').startsWith(head));
    if (hidden) continue;
    const place = /^([\s|+-]*File "([^"]+)", line )(\d+)(.*)$/.exec(line);
    const warned = /^((\S.*?):)(\d+)(: \w*Warning: .*)$/.exec(line);
    if (place) theirs = isTheirs(place[2]!);
    const [, before, file, n, after] = place ?? warned ?? [];
    if (file !== undefined) out.push(isTheirs(file) ? `${before}${back(n!)}${after}` : line);
    // A text that is never closed goes on into the checks and is found at their end, which is said as the learner's own last line.
    else if (theirs && /^[\s|]*(?:SyntaxError|IndentationError|TabError): /.test(line)) out.push(line.replace(/\bline (\d+)/g, (_, one: string) => `line ${Math.min(last, back(one))}`));
    else out.push(line);
  }
  return out.join('\n');
}

/** The last line that says why a program broke, without where it was: `IndexError: list index out of range`. */
const why = (errors: string): string => errors.trim().split('\n').findLast((line) => /\S/.test(line) && !/^\s*[\^~|]/.test(line))?.trim().slice(0, 300) ?? '';

/** A line as it is held to another: how many spaces there are says nothing. */
const evened = (line: string): string => line.trim().replace(/\s+/g, ' ');
const timesSaid = (n: number): string => (n === 1 ? 'once' : `${n} times`);
/** What is wrong with the lines a program has to print in any order, each exactly as often as it is listed: the first that is missing, else
 *  the first that came too often; null where all came. Other lines beside them do no harm. */
function amissIn(lines: readonly string[], listed: readonly string[]): string | null {
  const [wanted, came] = [new Map<string, number>(), new Map<string, number>()];
  for (const one of listed.map(evened)) wanted.set(one, (wanted.get(one) ?? 0) + 1);
  for (const one of lines) if (wanted.has(one)) came.set(one, (came.get(one) ?? 0) + 1);
  const counts = [...wanted].map(([line, n]) => ({ line, n, had: came.get(line) ?? 0 }));
  const missing = counts.find(({ n, had }) => had < n), often = counts.find(({ n, had }) => had > n);
  if (missing) return `It should print “${missing.line}”${missing.n > 1 ? ` ${timesSaid(missing.n)}` : ''}, and ${missing.had ? `prints it ${timesSaid(missing.had)}` : 'does not yet'}.`;
  return often ? `It prints “${often.line}” ${timesSaid(often.had)}, and should print it ${timesSaid(often.n)}.` : null;
}

/** Whether what came of a run is the lesson's answer, and what to look at where it is not. One that is refused, and was not run with the
 *  lesson's own lines, says that too after its own sentence. */
export function answerOf(lab: Judging, came: Came): Answer {
  const answer = judged(lab, came);
  const isAnswer = ![STOPPED, GONE, GONE_TOO].includes(came.stopped ?? '');
  if (answer.right || !came.unlike || !isAnswer) return answer;
  return { ...answer, says: `${answer.says}${/[.!?…]$/.test(answer.says) ? '' : '.'} ${came.unlike}` };
}
type Judging = Pick<ProgramLab, 'tests' | 'expect' | 'anyOrder' | 'done'> & Partial<Pick<ProgramLab, 'file'>>;
/** The same of what it printed alone. It is never right where its checks began and did not come to their end. A run with neither mark, in
 *  another language or kept from before, is judged by the checks that came. */
function judged(lab: Judging, came: Came): Answer {
  const no = (says: string): Answer => ({ right: false, says });
  if (came.stage === 'build') return no(`It could not be built. ${why(came.errors.replace(/\n\s*\|.*$/gm, '').split('\n').filter((line) => /error/i.test(line)).slice(0, 1).join('')) || 'Output says why.'}`);
  if (came.stopped === STOPPED) return no('It was stopped before it ended, so there is no answer to look at. Check it again.');
  if (came.stopped === GONE || came.stopped === GONE_TOO) return no(`${came.stopped} Does it add to something without end?`);
  const { cases, words } = readOutput(came.output, came.cut);
  const { checksAt, isWhole } = parted(came.output);
  const isBegun = checksAt !== Infinity;
  const wrong = cases.find((one) => !one.ok);
  // The page and the Lesson panel already put "Not yet." in front of a wrong answer, so a check's own closing one is left off here.
  if (wrong) return no(`${wrong.says.replace(/\s*Not yet\.$/, '')}.${cases.length > 1 ? ` ${cases.filter((one) => one.ok).length} of ${cases.length} are right.` : ''}`.replace(/([.!?])\./, '$1'));
  // From here on every check that came is right, so the last of them says how far they got.
  const last = cases.at(-1);
  const after = last && `after the check “${last.says}”`;
  if (came.stopped) {
    const far = after ?? (isBegun ? 'in the first check' : null);
    const said = came.stopped.replace(/^It\b/, 'it').replace(/^it ran longer than [\d.]+ seconds?/, (time) => (far ? `${time}, ${far}` : time));
    return no(`It was stopped: ${said} Is there a loop that never ends, or is it too slow for so much?`);
  }
  if (came.exit !== 0) return no(`It broke before it ended. ${why(came.errors)}`);
  const isNone = Boolean(lab.tests) && !cases.length;
  if (!isWhole && (isBegun || isNone)) {
    if (came.cut) return no('It printed more than is kept, so not every check could be looked at. Print less, and check it again.');
    if (isBegun || Object.hasOwn(CHECKED, endingOf(lab.file ?? ''))) return no(`It ended before ${after ? `every check was looked at, ${after}` : 'the first check was looked at'}. Does something in it leave the program, as exit() does?`);
  }
  if (isNone) return no('Nothing in it could be looked at.');
  let from = 0;
  const lines = words.split('\n').map(evened);
  const amiss = amissIn(lines, lab.anyOrder ?? []);
  if (amiss) return no(amiss);
  // A line may be said several ways, one under the other (what one version of a tool says and what another does): any one will do.
  for (const one of lab.expect ?? []) {
    const ways = one.split('\n').map(evened);
    const at = Math.min(...ways.map((way) => lines.indexOf(way, from)).filter((at) => at >= 0));
    const [wanted] = ways as [string];
    if (!Number.isFinite(at)) return no(ways.some((way) => lines.includes(way)) ? `It prints “${wanted}” too early.` : `It should print “${wanted}”${ways.length > 1 ? ` (or ${ways.slice(1).map((way) => `“${way}”`).join(', or ')})` : ''}, and does not yet.`);
    from = at + 1;
  }
  if (lab.done !== undefined) return { right: true, says: lab.done, markdown: true };
  return { right: true, says: cases.length > 1 ? `All ${cases.length} checks are right.` : 'It does what was asked.' };
}
