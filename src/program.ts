// A program in an ordinary language, as a file of a project: which language its name says, how its answer is looked at, and how what it
// prints is read. Most of what it prints is words. A line that begins with one of these marks is drawn instead: `@line` and `@dot` put a
// point in a chart, `@bars` and `@grid` are one picture of a row or a table of numbers, and several of one name are gone through like the
// steps of a run. `@step` is a line of the program and the values after it. `@ok` and `@no` say how a check went. Any language can print them, so nothing has to be brought in. Pure.

import type { Answer, ProgramLab } from './labs.ts';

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
}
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
}

/** More than can be seen apart, and as much as is drawn without a wait. */
const MOST_POINTS = 4000;
const MOST_FRAMES = 600;
const LARGEST = 128;
const isRow = (one: unknown): one is number[] => Array.isArray(one) && one.length > 0 && one.length <= 512 && one.every((n) => typeof n === 'number' && Number.isFinite(n));

export function readOutput(output: string): Read {
  const words: string[] = [];
  const cases: Case[] = [];
  const drawings = new Map<string, Drawing>();
  for (const line of output.split('\n')) {
    const [, mark, rest = ''] = /^@(ok|no|line|dot|bars|grid|step)\b[ \t]*(.*)$/.exec(line) ?? [];
    if (mark === 'ok' || mark === 'no') {
      cases.push({ ok: mark === 'ok', says: rest.trim() });
      continue;
    }
    if (mark === 'line' || mark === 'dot') {
      const said = /^(\S+)\s+(\S+)\s+(\S+)\s*$/.exec(rest);
      const [x, y] = [Number(said?.[2]), Number(said?.[3])];
      if (said && Number.isFinite(x) && Number.isFinite(y)) {
        const [name, of = name] = said[1]!.split('/', 2) as [string, string?];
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
      if (said && Array.isArray(rows) && rows.length > 0 && rows.length <= LARGEST && rows.every(isRow)) {
        const key = `${mark} ${said[1]}`;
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
        const had = drawings.get('steps');
        const all: Steps = had?.kind === 'steps' ? had : { kind: 'steps', name: 'steps', frames: [] };
        drawings.set('steps', all);
        if (all.frames.length < MOST_FRAMES) all.frames.push({ line: Number(said[1]), says: said[3]!, values: Object.fromEntries(Object.entries(values).map(([name, one]) => [name, String(one)])) });
        continue;
      }
    }
    words.push(line);
  }
  return { words: words.join('\n').replace(/\n+$/, ''), drawings: [...drawings.values()], cases };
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
 *  default is an object of its own, so that a True written out is told apart and says what it gave, and no name is added. */
const PYTHON = `
def check(says, got, want=object()):
    named = want is not check.__defaults__[0]
    want = want if named else True
    try:
        got = got() if callable(got) else got
        near = isinstance(want, float) and abs(want) < float('inf') and isinstance(got, (int, float)) and abs(got - want) <= 1e-6 * max(1.0, abs(want))
    except Exception as wrong:
        print(f"@no {says}: {type(wrong).__name__}: {wrong}".replace("\\n", " ")[:400])
        return
    print((f"@ok {says}" if near or got == want else f"@no {says}. It gave {got!r}, and should give {want!r}" if named else f"@no {says}. Not yet.").replace("\\n", " ")[:400])
`;
/** The same for a JavaScript lesson: check('what it says', () => f(1), 2). Numbers are held to a millionth where the one wanted is
 *  finite, also inside a list or an object; an endless one only by itself. It uses the language's own alone, so that it runs wherever
 *  the lesson does. A value is said as JSON says it, but for Infinity, -Infinity and NaN, which JSON says as null: they are said as
 *  themselves, marked on the way by a run of ~ that is nowhere in what JSON says, so that no string can pass for one. One written with
 *  no wanted value (or undefined, as the language takes it) wants true, and where it is not so says only "Not yet.". */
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
  const say = (line) => console.log(line.replace(/\\n/g, ' ').slice(0, 400));
  try {
    if (typeof got === 'function') got = got();
  } catch (wrong) {
    return say('@no ' + says + ': ' + ((wrong && wrong.name) || 'Error') + ': ' + ((wrong && wrong.message) || wrong));
  }
  say(same(got, want) ? '@ok ' + says : named ? '@no ' + says + '. It gave ' + shown(got) + ', and should give ' + shown(want) : '@no ' + says + '. Not yet.');
}
`;
const CHECKS: Readonly<Record<string, string>> = { py: PYTHON, js: JAVASCRIPT };
/** The program with what looks at its answer after it: the lines of what was written keep their numbers. */
export const joined = (code: string, { file, tests }: Pick<ProgramLab, 'file' | 'tests'>): string => (tests ? `${code.trimEnd()}\n\n${CHECKS[endingOf(file)] ?? ''}\n${tests.trimEnd()}\n` : code);

/** The last line that says why a program broke, without where it was: `IndexError: list index out of range`. */
const why = (errors: string): string => errors.trim().split('\n').findLast((line) => /\S/.test(line) && !/^\s*[\^~|]/.test(line))?.trim().slice(0, 300) ?? '';

/** Whether what came of a run is the lesson's answer, and what to look at where it is not. */
export function answerOf(lab: Pick<ProgramLab, 'tests' | 'expect' | 'done'>, came: Came): Answer {
  const no = (says: string): Answer => ({ right: false, says });
  if (came.stage === 'build') return no(`It could not be built. ${why(came.errors.replace(/\n\s*\|.*$/gm, '').split('\n').filter((line) => /error/i.test(line)).slice(0, 1).join('')) || 'Output says why.'}`);
  if (came.stopped) return no(`It was stopped: ${came.stopped.replace(/^It\b/, 'it')} Is there a loop that never ends?`);
  const { cases, words } = readOutput(came.output);
  const wrong = cases.find((one) => !one.ok);
  // The page and the Lesson panel already put "Not yet." in front of a wrong answer, so a check's own closing one is left off here.
  if (wrong) return no(`${wrong.says.replace(/\s*Not yet\.$/, '')}.${cases.length > 1 ? ` ${cases.filter((one) => one.ok).length} of ${cases.length} are right.` : ''}`.replace(/([.!?])\./, '$1'));
  if (came.exit !== 0) return no(`It broke before it ended. ${why(came.errors)}`);
  if (lab.tests && !cases.length) return no('Nothing in it could be looked at.');
  let from = 0;
  const lines = words.split('\n').map((line) => line.trim().replace(/\s+/g, ' '));
  // A line may be said several ways, one under the other (what one version of a tool says and what another does): any one will do.
  for (const one of lab.expect ?? []) {
    const ways = one.split('\n').map((way) => way.trim().replace(/\s+/g, ' '));
    const at = Math.min(...ways.map((way) => lines.indexOf(way, from)).filter((at) => at >= 0));
    const [wanted] = ways as [string];
    if (!Number.isFinite(at)) return no(ways.some((way) => lines.includes(way)) ? `It prints “${wanted}” too early.` : `It should print “${wanted}”${ways.length > 1 ? ` (or ${ways.slice(1).map((way) => `“${way}”`).join(', or ')})` : ''}, and does not yet.`);
    from = at + 1;
  }
  if (lab.done !== undefined) return { right: true, says: lab.done, markdown: true };
  return { right: true, says: cases.length > 1 ? `All ${cases.length} checks are right.` : 'It does what was asked.' };
}
