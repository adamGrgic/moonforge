// A recipe: what rocketfactory's engine is to do, a line each, in the words it takes itself: a command's name, then `name=value` for
// whatever is not as it usually is. A stroke has a `path` besides, the places it goes through. What is after a # says why. Pure: the
// lines read, one changed, one put in.

import type { CodeProblem } from '../../../moonglass/src/core/code.ts';

/** A value a command takes, as the engine's own list of its commands says it. */
export interface Param {
  name: string;
  label: string;
  type: 'scalar' | 'bool' | 'choice' | 'colour' | 'curve' | 'text';
  default: unknown;
  of?: readonly string[];
  min?: number;
  max?: number;
  step?: number;
}
export interface Command {
  id: string;
  title: string;
  summary: string;
  params: readonly Param[];
}

export interface Step {
  /** Its line, the first being 1. */
  line: number;
  id: string;
  /** What the engine is told. */
  words: string;
  /** A stroke's places: x, y and how hard it is pressed, 0 to 1, one after another. */
  path: readonly (readonly [number, number, number])[] | null;
}

/** The brushes: what they do is a stroke along a path, and not a command. */
const STROKES = /^paint\./;
export const isStroke = (id: string): boolean => STROKES.test(id);
/** More steps than anybody goes through by hand: each has a picture of its own, kept. */
export const MOST = 60;

/** A line without what is said of it. A colour's # has no space before it. */
const bare = (line: string): string => line.replace(/(^|\s)#.*$/, '').trim();

function pathOf(text: string): Step['path'] | string {
  const points = text.split(';').map((one) => one.split(',').map(Number));
  if (points.some((one) => one.length < 2 || one.length > 3 || one.some((n) => !Number.isFinite(n)))) return 'A path is places written x,y with ; between them. A third number says how hard it is pressed: 120,80,0.5.';
  return points.map(([x, y, press = 1]) => [x!, y!, Math.max(0, Math.min(1, press))] as const);
}

export function stepsOf(text: string): { steps: Step[]; problems: CodeProblem[] } {
  const steps: Step[] = [];
  const problems: CodeProblem[] = [];
  text.split('\n').forEach((whole, at) => {
    const words = bare(whole).split(/\s+/).filter(Boolean);
    const [id] = words;
    if (!id) return;
    const line = at + 1;
    if (steps.length === MOST) return void (problems.some((one) => /at most/.test(one.says)) || problems.push({ line, says: `A recipe has at most ${MOST} steps: go on in another.` }));
    if (!isStroke(id)) return void steps.push({ line, id, words: words.join(' '), path: null });
    const given = words.find((one) => one.startsWith('path='));
    const path = given ? pathOf(given.slice(5)) : 'A stroke goes along a path: write path=100,100;300,200, or draw it on the picture.';
    if (typeof path === 'string') problems.push({ line, says: path });
    else steps.push({ line, id, words: words.filter((one) => one !== given).join(' '), path });
  });
  return { steps, problems };
}

/** What a line says of one of its values, as it is written; null where it is as usual. */
export function given(line: string, name: string): string | null {
  return bare(line).split(/\s+/).find((one) => one.startsWith(`${name}=`))?.slice(name.length + 1) ?? null;
}

/** The text with one value of one line said: changed where it stands, else after the last. What is said of the line stays. */
export function saying(text: string, line: number, values: Readonly<Record<string, string>>): string {
  const lines = text.split('\n');
  let one = lines[line - 1];
  if (one === undefined) return text;
  for (const [name, value] of Object.entries(values)) {
    const there = new RegExp(`(\\s)${name}=\\S*`);
    const words = bare(one);
    one = there.test(words) ? one.replace(there, `$1${name}=${value}`) : one.replace(words, `${words} ${name}=${value}`);
  }
  lines[line - 1] = one;
  return lines.join('\n');
}

/** What a command begins with where it needs a place in the picture: the middle of it. */
function begun(id: string, width: number, height: number): string {
  const at = (x: number, y: number) => `${Math.round(width * x)},${Math.round(height * y)}`;
  if (isStroke(id)) return ` path=${at(0.25, 0.6)};${at(0.5, 0.4)};${at(0.75, 0.6)}`;
  if (id.endsWith('.lasso')) return ` points=${at(0.5, 0.25)};${at(0.75, 0.7)};${at(0.25, 0.7)}`;
  const [x, y, right, low] = [at(0.3, 0.3), at(0.7, 0.7)].flatMap((one) => one.split(','));
  if (id.endsWith('.marquee')) return ` x0=${x} y0=${y} x1=${right} y1=${low}`;
  if (id.endsWith('.wand')) return ` x=${x} y=${y}`;
  return '';
}

/** The text with a command put in after a line, and which line it is then. */
export function putIn(text: string, after: number, id: string, size: { width: number; height: number }): { text: string; line: number } {
  const lines = text === '' ? [] : text.split('\n');
  // After the last thing said, and not after empty lines at the end.
  let at = Math.min(after, lines.length);
  if (after >= lines.length) while (at > 0 && !lines[at - 1]!.trim()) at -= 1;
  lines.splice(at, 0, id + begun(id, size.width, size.height));
  return { text: lines.join('\n'), line: at + 1 };
}

/** How a person's hand on the picture says where, for a command that has a place; null for one that has none. */
export type ByHand = 'stroke' | 'box' | 'outline' | 'spot';
export const byHand = (id: string): ByHand | null => (isStroke(id) ? 'stroke' : id.endsWith('.marquee') ? 'box' : id.endsWith('.lasso') ? 'outline' : id.endsWith('.wand') ? 'spot' : null);

/** Most places a hand's line is written with: more are read by nobody, and the engine takes no longer words. */
const MOST_PLACES = 80;
/** What a hand's way over the picture says for a command: the values of its line. */
export function drawnAs(how: ByHand, places: readonly (readonly [number, number])[]): Record<string, string> | null {
  const round = places.map(([x, y]) => [Math.round(x), Math.round(y)] as const);
  const [first, last] = [round[0], round.at(-1)];
  if (!first || !last) return null;
  if (how === 'spot') return { x: `${last[0]}`, y: `${last[1]}` };
  if (how === 'box') return first[0] === last[0] || first[1] === last[1] ? null : { x0: `${Math.min(first[0], last[0])}`, y0: `${Math.min(first[1], last[1])}`, x1: `${Math.max(first[0], last[0])}`, y1: `${Math.max(first[1], last[1])}` };
  const every = Math.max(1, Math.ceil(round.length / MOST_PLACES));
  const kept = round.filter((_, at) => at % every === 0 || at === round.length - 1);
  if (how === 'outline' && kept.length < 3) return null;
  return { [how === 'stroke' ? 'path' : 'points']: kept.map((one) => one.join(',')).join(';') };
}
