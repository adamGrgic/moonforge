// What a lesson's code was measured to do, from Check to the hall (docs/factory.md, part 4): whether what a right answer printed is the one
// result its step asks for, what that result is bound to, how it is kept, and how one that was kept stands now. A result is only ever of
// the code, the data and the check it came from: where any of them is another now, it is to be measured again. Pure.

import type { ProgramLab } from '../labs.ts';
import type { Given } from '../program.ts';
import { endingOf } from '../program.ts';
import { revisionOf } from '../revision.ts';
import type { Need } from './data.ts';
import { dataLines } from './data.ts';
import type { HallFile, Roles, RoleStep } from './file.ts';
import { asData, rolesOf } from './file.ts';
import type { Result } from './results.ts';
import { resultProblems } from './results.ts';

/** What a result came from, each by its revision. */
export interface Bound {
  code: string;
  /** Both sets, as the program was given them; of nothing where a lesson works on nothing. */
  data: string;
  /** What looks at the answer, and the step it is of. */
  check: string;
}
/** Whoever asked for a check. */
export type By = 'person' | 'agent';
/** A result as it is kept. */
export interface Measured {
  v: 1;
  /** The step it is of, such as `inspect.judge`. */
  step: string;
  by: By;
  /** When it was measured, as `2027-01-04T18:02:11Z`. */
  at: string;
  result: Result;
  of: Bound;
}

/** Where the result of a lesson is kept, in its part's own store, beside its code: by the lesson's id. */
export const measuredOf = (lesson: string): string => `moonforge.measured.${lesson}`;

/** What a lesson's file works on in a factory. It is given as lines of Python: a file in another language, which somebody put beside the
 *  lesson's, is run as it is. */
export const givenFor = (factory: HallFile | null, name: string, hall: Need | undefined): Given | null => (factory && hall && endingOf(name) === 'py' ? dataLines(factory, hall) : null);
/** What a check of this code is of: `given` is what the lesson works on (`dataLines`), null where that is nothing. */
export const boundTo = (code: string, { tests, expect, anyOrder, hall }: Pick<ProgramLab, 'tests' | 'expect' | 'anyOrder' | 'hall'>, given: Given | null): Bound => ({
  code: revisionOf(code),
  data: revisionOf(given ? `${given.first}\n${given.second}` : ''),
  // A check with no lines in any order is the one it was before there were such.
  check: revisionOf(JSON.stringify([hall?.step, tests, expect, ...(anyOrder ? [anyOrder] : [])])),
});
export const sameBound = (one: Bound, other: Bound): boolean => one.code === other.code && one.data === other.data && one.check === other.check;

/** A step by its id within its role, such as `inspect.judge`; undefined where the roles have none. */
export function roleStep(roles: Roles | null, id: string): RoleStep | undefined {
  const [role, name = ''] = id.split('.');
  const steps = roles ? rolesOf(roles).find(([one]) => one === role)?.[1].steps : undefined;
  return steps && Object.hasOwn(steps, name) ? steps[name] : undefined;
}

/** What is wrong with a result that has its form, by what its step hands over and by how many things the lesson is judged on. */
function misfits(result: Result, need: Need, gives: RoleStep['gives']): string[] {
  if ('orders' in result) {
    if (gives !== 'readings') return ['The result has the counts of a reader, and this step hands over bad, missed, good and stopped.'];
    if (need.data !== 'orders') return ['The result has the counts of a reader of orders, and this lesson works on none.'];
    const all = need.plain + need.hard;
    return result.orders === all ? [] : [`"orders" is ${result.orders}, and the lesson is judged on ${all}.`];
  }
  if (gives !== 'sorting') return ['The result has the counts of what sorts, and this step hands over orders, wrong, unlisted, tokens and first.'];
  const { bad, good } = result;
  if (need.data === 'cars') return bad === need.faulty && good === need.good ? [] : [`"bad" is ${bad} and "good" is ${good}, and the lesson is judged on ${need.faulty} bad and ${need.good} good.`];
  // How many readings are bad is the reader's doing. One that is neither bad nor good for this step is in no count.
  const all = need.plain + need.hard;
  return bad + good <= all ? [] : [`"bad" and "good" are ${bad + good} together, and the lesson is judged on ${all} orders.`];
}

/**
 * The result a right answer handed over, from what stood after each `@result` it printed; or what is wrong, in sentences. A step that acts
 * needs exactly one, of its own form and as large as the lesson's data. Null for a step that only counts, or is an outline yet: it needs
 * none, and nothing is said of one that was printed.
 */
export function handedOver(printed: readonly string[], need: Need, roles: Roles | null): { result: Result } | { wrong: string[] } | null {
  const step = roleStep(roles, need.step);
  if (!step) return { wrong: [`The roles of this factory have no step ${asData(need.step)}.`] };
  if (!step.gives) return null;
  if (!printed.length) return { wrong: ['The check handed over no result. If your code prints very much, print less and check it again.'] };
  if (printed.length > 1) return { wrong: [`There are ${printed.length} lines that begin with @result, and the check prints one. If your code prints one too, take it out and check it again.`] };
  let result: unknown;
  try {
    result = JSON.parse(printed[0]!);
  } catch {
    return { wrong: [`What stands after @result is not JSON: ${asData(printed[0]!.slice(0, 60))}.`] };
  }
  const problems = resultProblems(result);
  const wrong = problems.length ? problems : misfits(result as Result, need, step.gives);
  return wrong.length ? { wrong } : { result: result as Result };
}

/** A result as it was kept; null where none was, or none that can be read. */
function measuredIn(kept: string | null): Measured | null {
  try {
    const one = JSON.parse(kept ?? '') as Partial<Measured> | null;
    const words = [one?.step, one?.at, one?.of?.code, one?.of?.data, one?.of?.check];
    return one?.v === 1 && (one.by === 'person' || one.by === 'agent') && words.every((each) => typeof each === 'string') && !resultProblems(one.result).length ? (one as Measured) : null;
  } catch {
    return null;
  }
}

/** How a lesson's result stands: good, with what was measured; to be measured again; or none. One that is not good is not handed on, so that
 *  nobody can show it. */
export type Standing = { is: 'good'; measured: Measured } | { is: 'again' } | { is: 'none' };
/** How what is kept of a lesson (`measuredOf`) stands, by what a check of it would be of now (`boundTo`). */
export function standingOf(kept: string | null, now: Bound): Standing {
  const measured = measuredIn(kept);
  if (!measured) return { is: 'none' };
  return sameBound(measured.of, now) ? { is: 'good', measured } : { is: 'again' };
}
