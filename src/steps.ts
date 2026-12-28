// The steps of a lesson on its page. A lesson may have several code cells, each with its own file, the code it begins with and its own
// check: each is a step, judged by a Check my answer of its own under it. A right answer goes on to the next step, and after the last to
// the next lesson; the lesson is done once every step is right. Pure.

import type { Piece } from './notebook.ts';

/** The lesson a file of it is of, by its id: a step's (`<lesson>--s-<file>`) and an example's (`<lesson>--e-<file>`) less what follows
 *  the `--`; a lesson's own id as it is. */
export const lessonOf = (id: string): string => id.replace(/--.*$/, '');

/** What a check is asked of: whether a lab can say an answer is right. */
export interface Checks {
  kind: string;
  check?: unknown;
  tests?: unknown;
  expect?: unknown;
  anyOrder?: unknown;
}
export const checkable = (lab: Checks | null | undefined): boolean => !!lab && (!!lab.check || (lab.kind === 'program' && !!(lab.tests || lab.expect || lab.anyOrder)));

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


/** The step before the one a file is; null for the first, and for a file that is no step. */
export function stepBefore(steps: readonly Judged[], file: string): Judged | null {
  const at = steps.findIndex((one) => one.file === file);
  return at > 0 ? steps[at - 1]! : null;
}

/**
 * What a step that goes on from the one above (`on`) adds after it: its start, which the course packs as the answer of the step above
 * with the step's own code after three empty lines, less that answer. A start that does not begin with it is all the step's own.
 */
export function ownStart(start: string, above: string | undefined): string {
  if (!above?.trim()) return start;
  const head = above.trimEnd();
  if (start.trimEnd() === head) return '';
  return start.startsWith(`${head}\n\n\n`) ? start.slice(head.length + 3) : start;
}

/** The code a step that goes on begins with once the step above is right: the learner's own code there, and its own after it. */
export const carried = (learner: string, own: string): string => (own.trim() ? `${learner.trimEnd()}\n\n\n${own}` : learner);

/** What a file is put back to, and whether that is the learner's code in the step above with its own after it, or what it came with. */
export interface Back {
  text: string;
  above: boolean;
}
/** How a file that was put back is, in a few words, for the notice and for the agent: `whose` code is in the step above. */
export const backSaid = ({ above }: Pick<Back, 'above'>, whose = 'your'): string => (above ? `as it began, with ${whose} code from the step above` : 'as it came');
/** Said where a step is not put back, since it is folded still. */
export const waitsSaid = (name: string): string => `${name} waits for the step above to be right, and is left as it is until then.`;

/** Said of a step that was right until its code changed as it shipped, wherever it is: its line in the index, the step on the page, and
 *  what the agent is told. It is no longer done, as a step done in the lesson before it (before.ts) still is. */
export const ANSWER_AGAIN = 'Done before. Its code changed since, so it is to be answered again.';

/** The steps that go on from the one above and wait for it: folded, their code not shown, until the step above is right. */
export const waitingOf = (steps: readonly Judged[], goesOn: (file: string) => boolean, right: ReadonlySet<string>): Set<string> =>
  new Set(steps.filter((one) => { const above = stepBefore(steps, one.file); return !!above && goesOn(one.file) && !right.has(above.file); }).map((one) => one.file));
