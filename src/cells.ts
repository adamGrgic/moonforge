// Which cell is which as a lesson changes: a cell is told by its file, or by a key of its own, and never by its number, which is another's
// once a cell is put in above it. What is held of a cell (that it is in focus, the step it stands at, the words being written in it) is
// held by that. Pure.

import type { Piece } from './notebook.ts';
import { revisionOf } from './revision.ts';

/** How many letters two texts have alike at their two ends. */
function alike(one: string, other: string): number {
  const most = Math.min(one.length, other.length);
  let top = 0;
  while (top < most && one[top] === other[top]) top += 1;
  let end = 0;
  while (end < most - top && one[one.length - 1 - end] === other[other.length - 1 - end]) end += 1;
  return top + end;
}

/**
 * Which cell each cell of a lesson was in the lesson before it changed, by its number there; null for one that is new. A file is itself
 * wherever it stands. The others are found by what they say, in their order, and where that changed too, by where they stand among those
 * that did not.
 */
export function matched(before: readonly Piece[], after: readonly Piece[]): (number | null)[] {
  const out: (number | null)[] = after.map((one) => {
    const at = one.file ? before.findIndex((each) => each.file === one.file) : -1;
    return at < 0 ? null : at;
  });
  const own = (all: readonly Piece[]) => all.flatMap((one, at) => (one.file ? [] : [at]));
  const [was, now] = [own(before), own(after)];
  const same = (i: number, j: number) => before[was[i]!]!.kind === after[now[j]!]!.kind && before[was[i]!]!.text === after[now[j]!]!.text;
  const pair = (i: number, j: number) => void (out[now[j]!] = was[i]!);
  let top = 0;
  while (top < was.length && top < now.length && same(top, top)) (pair(top, top), (top += 1));
  let [a, b] = [was.length, now.length];
  while (a > top && b > top && same(a - 1, b - 1)) ([a, b] = [a - 1, b - 1]), pair(a, b);

  /** Cells between two that are the same in both, which all say something else now. */
  const between = (i: number, to: number, j: number, end: number) => {
    // As many as there were: each was written in, or is in another language, where it stands.
    if (to - i === end - j) for (let k = 0; i + k < to; k += 1) pair(i + k, j + k);
    else
      for (let from = j; i < to; i += 1) {
        let best = -1;
        let most = -1;
        for (let k = from; k < end; k += 1) {
          if (before[was[i]!]!.kind !== after[now[k]!]!.kind) continue;
          const how = alike(before[was[i]!]!.text, after[now[k]!]!.text);
          if (how > most) [best, most] = [k, how];
        }
        if (best >= 0) (pair(i, best), (from = best + 1));
      }
  };
  // How many cells the rest of the two have in common, from each pair of cells on.
  const [n, m] = [a - top, b - top];
  const long = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i -= 1) for (let j = m - 1; j >= 0; j -= 1) long[i]![j] = same(top + i, top + j) ? long[i + 1]![j + 1]! + 1 : Math.max(long[i + 1]![j]!, long[i]![j + 1]!);
  let [i, j, fromI, fromJ] = [0, 0, 0, 0];
  while (i < n && j < m) {
    if (same(top + i, top + j)) {
      between(top + fromI, top + i, top + fromJ, top + j);
      pair(top + i, top + j);
      [i, j] = [i + 1, j + 1];
      [fromI, fromJ] = [i, j];
    } else if (long[i + 1]![j]! >= long[i]![j + 1]!) i += 1;
    else j += 1;
  }
  between(top + fromI, a, top + fromJ, b);
  return out;
}

const signOf = (one: Piece): string => `${one.kind}:${revisionOf(one.text)}`;
/** A cell as it is kept until the app is opened again, when no key is known: its file, or what it says and which of those that say it. */
export function markOf(pieces: readonly Piece[], at: number): string | null {
  const one = pieces[at];
  if (!one) return null;
  return one.file ?? `${signOf(one)}:${pieces.slice(0, at).filter((each) => !each.file && signOf(each) === signOf(one)).length}`;
}
/** The number of the cell kept so; null where there is none. */
export function markedAt(pieces: readonly Piece[], mark: string): number | null {
  const at = pieces.findIndex((_, k) => markOf(pieces, k) === mark);
  return at < 0 ? null : at;
}

interface Seen {
  pieces: readonly Piece[];
  keys: readonly string[];
  next: number;
}

/** The cells of the lessons looked at, each with its key: its file's id, or one given to it as it was first seen, which it keeps however
 *  the lesson changes round it and in it. */
export class Cells {
  private readonly all = new Map<string, Seen>();
  private now: Seen = { pieces: [], keys: [], next: 0 };

  /** The keys of a lesson's cells as they stand now, by their numbers. It is the lesson asked about until another is looked at. */
  look(of: string, pieces: readonly Piece[]): readonly string[] {
    const was = this.all.get(of);
    if (was?.pieces !== pieces) {
      let next = was?.next ?? 0;
      const from = was ? matched(was.pieces, pieces) : [];
      const keys = pieces.map((one, at) => one.file ?? was?.keys[from[at] ?? -1] ?? `${of}#${next++}`);
      this.all.set(of, { pieces, keys, next });
    }
    this.now = this.all.get(of)!;
    return this.now.keys;
  }
  key = (at: number): string | null => this.now.keys[at] ?? null;
  /** Where the cell with a key stands now; null where it is not in this lesson. */
  at(key: string | null): number | null {
    const at = key === null ? -1 : this.now.keys.indexOf(key);
    return at < 0 ? null : at;
  }
  mark = (at: number): string | null => markOf(this.now.pieces, at);
  marked = (mark: string): number | null => markedAt(this.now.pieces, mark);
}
