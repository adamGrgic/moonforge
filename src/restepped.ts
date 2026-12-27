// A course's steps after a lesson's first are named after their files (`<lesson>--s-<file>`), as its examples are, and no longer by
// their place (`<lesson>--2`), so that a step put in before another moves nothing written in it onto the wrong one. What a person kept
// under a step's old name is carried to its new one once: its code, its runs, what it last came to, whether it was right, and where it
// is named in the part's tree, what was taken of it, what is open and the lessons done. Pure but for where it is kept.

import type { Kept } from '../../moonglass/src/core/kept.ts';
import type { Begins } from './tree.ts';
import { SETS } from './tree.ts';
import { readTaken } from './updates.ts';
import { AGAIN, DONE, renamedIn as progressRenamed, RIGHT } from './progress.ts';

/** Said among what came once what was kept under a step's old name is under its new one. */
export const STEPS_NAMED = 'stepnames';

/** A file's name as an id is made of it, and its name as it was taken, compared: less its ending, in small letters. */
const stem = (file: string): string => file.replace(/\.[a-z]+$/i, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

/**
 * The old name of each step of what a part begins with, by the new one it has now: as it was taken, by its file's name, where the part
 * was opened since its steps came, and else by its place among the lesson's steps. A step that is named as it was is left out, as are
 * those of the lessons that come with the app itself, which keep their numbers.
 */
export function stepNames(of: Begins, kept: Kept): Map<string, string> {
  const names = new Map<string, string>();
  const taken = readTaken(kept.read('moonforge.taken'));
  for (const lab of SETS[of] ?? []) {
    const steps = (lab.steps ?? []).filter((one) => !one.example);
    const took = taken?.lessons[lab.id]?.steps;
    const old = (id: string) => id.startsWith(`${lab.id}--`) && /^\d+$/.test(id.slice(lab.id.length + 2));
    if (took)
      for (const was of took) {
        const now = steps.find((one) => stem(one.file ?? one.id) === stem(was.file));
        if (old(was.id) && now && now.id !== was.id) names.set(was.id, now.id);
      }
    else
      for (const [at, one] of steps.entries()) {
        const was = `${lab.id}--${at + 2}`;
        if (one.id !== was) names.set(was, one.id);
      }
  }
  return names;
}

/** Every id said in a kept text given its new name, as a whole word: `x--2` in `"x--2"` and in `c:part:x--2`, never in `x--20`. */
export const renamedIn = (text: string, names: ReadonlyMap<string, string>): string => text.replace(/[a-z0-9-]+/g, (one) => names.get(one) ?? one);

/** What a part keeps that names its components. */
const NAMING = ['moonforge.tree', 'moonforge.taken', 'moonforge.open', 'moonforge.lab', 'moonforge.where'];
/** What a component's own is kept under, by its id. */
const OWN = ['moonforge.code.', 'moonforge.draft.', 'moonforge.runs.', 'moonforge.ran.'];
/** What is kept for every part that names their components. */
const EVERYWHERE = ['moonforge.tabs'];

/** Carries what one part, `here`, kept under each step's old name to its new one. Nothing is written over what a step's new name has
 *  already, and what was under the old name stays, read no more. */
export function carryIn(here: Kept, names: ReadonlyMap<string, string>): void {
  if (!names.size) return;
  for (const [was, now] of names)
    for (const key of OWN) {
      const text = here.read(`${key}${was}`);
      if (text !== null && here.read(`${key}${now}`) === null) here.write(`${key}${now}`, text);
    }
  for (const key of NAMING) {
    const text = here.read(key);
    if (text !== null && renamedIn(text, names) !== text) here.write(key, renamedIn(text, names));
  }
  // What was right, and what is to be answered again, is kept by progress.ts, its one writer.
  for (const key of [RIGHT, AGAIN] as const) progressRenamed(here, key, (one) => names.get(one) ?? one);
}

/** The same in every part, and in what is kept for them all: `at` is where a part keeps its own. Answers how many were carried. */
export function carrySteps(kept: Kept, parts: readonly { id: string; begins?: Begins }[], at: (part: string) => Kept): number {
  const all = new Map<string, string>();
  for (const part of parts) {
    const names = stepNames(part.begins ?? 'labs', at(part.id));
    for (const [was, now] of names) all.set(was, now);
    carryIn(at(part.id), names);
  }
  if (!all.size) return 0;
  for (const key of EVERYWHERE) {
    const text = kept.read(key);
    if (text !== null && renamedIn(text, all) !== text) kept.write(key, renamedIn(text, all));
  }
  progressRenamed(kept, DONE, (line) => renamedIn(line, all));
  return all.size;
}
