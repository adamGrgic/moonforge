// The runs of a file there have been: each code it had that worked, when, and how long the engine took over it. Nothing is asked of
// anybody: a run is noted once the code has been left alone for a moment. The code is all that is kept of it, since the same code makes
// the same picture again; what does not come again, the time it took and the engine it was done by, is kept with it. Pure but for the
// moment waited.

import type { Kept } from '../../moonglass/src/core/kept.ts';

export interface Run {
  /** When, in milliseconds, which is also what it is known by. */
  at: number;
  code: string;
  /** What each step of a recipe took, and the engine's build that did it. */
  took?: number[];
  engine?: string;
}

/** More than anybody goes back through: the oldest goes as one comes. */
export const MOST = 30;

export class Runs {
  private readonly kept: Kept;
  private readonly held = new Map<string, readonly Run[]>();
  constructor(kept: Kept) {
    this.kept = kept;
  }

  /** The runs of a file, the newest first. */
  of(file: string): readonly Run[] {
    const had = this.held.get(file);
    if (had) return had;
    let all: Run[] = [];
    try {
      all = (JSON.parse(this.kept.read(`moonforge.runs.${file}`) ?? '[]') as Run[]).filter((one) => typeof one.at === 'number' && typeof one.code === 'string');
    } catch {
      /* none that can be read */
    }
    this.held.set(file, all);
    return all;
  }

  /** Notes a run, where it is another than the last: other code, or the same done by another engine. */
  note(file: string, run: Omit<Run, 'at'>, at = Date.now()): void {
    const all = this.of(file);
    const last = all[0];
    if (last && last.code === run.code && (last.engine === run.engine || !run.engine)) return;
    // The same moment twice would be one run by its name.
    const made: Run = { at: Math.max(at, (last?.at ?? 0) + 1), ...run };
    // What was noted before the engine had answered is made whole, and not a run of its own.
    const rest = last && last.code === run.code && !last.engine ? all.slice(1) : all;
    const next = [made, ...rest].slice(0, MOST);
    this.held.set(file, next);
    this.kept.write(`moonforge.runs.${file}`, JSON.stringify(next));
  }

  /** What another window noted. */
  again(file: string): void {
    this.held.delete(file);
  }
}

/** What became of a code, in a few words: the words of one line that are others, or how many lines. */
export function whatChanged(before: string, now: string): string {
  if (before === now) return 'the same code';
  const [a, b] = [before.split('\n'), now.split('\n')];
  let from = 0;
  while (from < a.length && from < b.length && a[from] === b[from]) from += 1;
  let end = 0;
  while (end < a.length - from && end < b.length - from && a[a.length - 1 - end] === b[b.length - 1 - end]) end += 1;
  const [was, is] = [a.slice(from, a.length - end), b.slice(from, b.length - end)];
  const line = `line ${from + 1}`;
  const short = (text: string) => (text.length > 28 ? `${text.slice(0, 27)}…` : text);
  if (was.length === 1 && is.length === 1) {
    const [x, y] = [was[0]!.trim().split(/\s+/), is[0]!.trim().split(/\s+/)];
    const other = x.length === y.length ? x.flatMap((word, k) => (word === y[k] ? [] : [[word, y[k]!] as const])) : [];
    // A value is said by its name and what it was and is: `mode screen → multiply`.
    if (other.length === 1) {
      const [p, q] = other[0]!;
      const name = /^([\w.]+)=/.exec(p)?.[1];
      return name && q.startsWith(`${name}=`) ? `${line}: ${name} ${short(p.slice(name.length + 1))} → ${short(q.slice(name.length + 1))}` : `${line}: ${short(p)} → ${short(q)}`;
    }
    return `${line}: ${short(is[0]!.trim() || 'emptied')}`;
  }
  const lines = (n: number) => `${n} ${n === 1 ? 'line' : 'lines'}`;
  if (!was.length) return `${line}: ${lines(is.length)} added`;
  if (!is.length) return `${line}: ${lines(was.length)} taken out`;
  return `${line}: ${lines(Math.max(was.length, is.length))} changed`;
}

/** Two pictures of a size, dot by dot: where they differ, made plain, and how much of them does. */
export function differ(a: Uint8ClampedArray, b: Uint8ClampedArray): { picture: Uint8ClampedArray<ArrayBuffer>; share: number; most: number } {
  const picture = new Uint8ClampedArray(a.length);
  let dots = 0;
  let most = 0;
  for (let at = 0; at < a.length; at += 4) {
    let far = 0;
    for (let k = 0; k < 3; k += 1) {
      const by = Math.abs(a[at + k]! * (a[at + 3]! / 255) - b[at + k]! * (b[at + 3]! / 255));
      far = Math.max(far, by);
      picture[at + k] = by * 4;
    }
    picture[at + 3] = 255;
    if (far >= 1) dots += 1;
    most = Math.max(most, far);
  }
  return { picture, share: a.length ? dots / (a.length / 4) : 0, most: Math.round(most) };
}
