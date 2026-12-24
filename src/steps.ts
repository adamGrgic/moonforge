// The steps of a lesson on its page. A lesson may have several code cells, each with its own file, the code it begins with and its own
// check: each is a step, judged by a Check my answer of its own under it. A right answer goes on to the next step, and after the last to
// the next lesson; the lesson is done once every step is right. Pure.

import type { Piece } from './notebook.ts';

/** What a check is asked of: whether a lab can say an answer is right. */
export interface Checks {
  kind: string;
  check?: unknown;
  tests?: unknown;
  expect?: unknown;
}
export const checkable = (lab: Checks | null | undefined): boolean => !!lab && (!!lab.check || (lab.kind === 'program' && !!(lab.tests || lab.expect)));

/** A step: the cell it is, by its place among the lesson's pieces, and the file of that cell. */
export interface Judged {
  at: number;
  file: string;
}

/**
 * The cells of a lesson that a Check my answer judges, in the order they stand: each file whose own lab can be checked. Where no file
 * has a lab of its own, as in a lesson somebody made from one that ships, the lesson's lab judges the first file of its kind.
 */
export function judgedOf(pieces: readonly Piece[], own: (file: string) => Checks | null, lesson: Checks | null): Judged[] {
  const steps = pieces.flatMap((piece, at): Judged[] => (piece.file && checkable(own(piece.file)) ? [{ at, file: piece.file }] : []));
  if (steps.length || !checkable(lesson)) return steps;
  const at = pieces.findIndex((one) => one.file !== null && one.kind === lesson!.kind);
  return at < 0 ? [] : [{ at, file: pieces[at]!.file! }];
}

/** The step after the one a file is; null after the last, and for a file that is no step. */
export function stepAfter(steps: readonly Judged[], file: string): Judged | null {
  const at = steps.findIndex((one) => one.file === file);
  return at < 0 ? null : (steps[at + 1] ?? null);
}

/** Where a step begins on the page, to be gone to: the first words between it and the cell before, which introduce it; else its cell. */
export function introOf(pieces: readonly Piece[], before: number, step: Judged): number {
  for (let at = before + 1; at < step.at; at += 1) if (pieces[at]!.kind === 'words') return at;
  return step.at;
}

/** Whether every step of a lesson is right: each file among those that were. A lesson of one step is right once that step is. */
export const allRight = (steps: readonly Judged[], right: ReadonlySet<string>): boolean => steps.every((one) => right.has(one.file));

/** The files whose answers were right, as they are kept; none where nothing is, or nothing that can be read. */
export const RIGHT = 'moonforge.right';
export function rightIn(kept: string | null): Set<string> {
  try {
    const all = JSON.parse(kept ?? '[]') as unknown;
    return new Set(Array.isArray(all) ? all.filter((one): one is string => typeof one === 'string') : []);
  } catch {
    return new Set();
  }
}
