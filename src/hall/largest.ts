// For the tests alone: factory files as large as `hallProblems` lets one be, so that what a program is given is measured at its largest
// (data.test.ts, and scripts/engine.test.mjs through the runner the build carries). The app never reads this.

import type { HallFile, Product, Roles } from './file.ts';
import { MARKS, TINTS } from './file.ts';

/** Five roles of four steps, as short as they can be said. */
const steps = (ids: string) => Object.fromEntries(ids.split(' ').map((id) => [id, { is: 'A step.' }]));
export const ROLES: Roles = {
  roles: 1,
  orders: { is: 'A role.', steps: steps('read check unsure sheet') },
  inspect: { is: 'A role.', steps: steps('known score judge gate') },
  arm: { is: 'A role.', besides: { at: 'the id of the station it works at', places: 'what it puts in place' }, steps: steps('reward try explore learned') },
  compute: { is: 'A role.', steps: steps('count batch small share') },
  assistant: { is: 'A role.', steps: steps('tools handbook guard ask') },
};

/** The letters a file is written in here: `plain` are one byte each and `wide` are four. A `mark` is not seen, may stand in a description
 *  and in the name of an option, and is fourteen bytes in a program. */
const LETTERS = { plain: [...'abcdefghijklmnopqrstuvwxyz'], wide: Array.from({ length: 26 }, (_, k) => String.fromCodePoint(0x20000 + k)) };
const MARK = '\u{e0041}';

/** A right factory file with so many products, each of six options of eight words, every name and word as long as it may be. */
export function largest(letters: keyof typeof LETTERS, products: number, marks = false): HallFile {
  const all = LETTERS[letters];
  let made = 0;
  /** Another word each time, as long as it is asked to be. */
  const word = (long: number): string => {
    let [n, end] = [(made += 1), ''];
    for (let k = 0; k < 3; k += 1) [n, end] = [Math.floor(n / 26), all[n % 26]! + end];
    return `${all[0]!.toUpperCase()}${all[1]!.repeat(long - 4)}${end}`;
  };
  const told = (long: number): string => (marks ? `${word(6)}${MARK.repeat(long - 6)}` : word(long));
  const words = { product: '', products: '', order: '', orders: '', fault: '', faults: '', worker: '', workers: '' };
  for (const key of Object.keys(words) as (keyof typeof words)[]) words[key] = word(4);
  const look = { shape: 'desk' as const, tint: 'blue' as const };
  const area = (role: string) => ({ name: word(4), does: word(4), ...look, steps: Object.fromEntries(Object.keys((ROLES[role] as { steps: object }).steps).map((id) => [id, word(4)])) });
  return {
    hall: 1,
    name: word(4),
    makes: word(4),
    says: word(4),
    words,
    materials: [{ id: 'm', name: word(4), mark: MARKS[0], tint: TINTS[0] }],
    line: ['a', 'b'].map((id) => ({ id, name: word(4), does: word(4), ...look })),
    products: Array.from({ length: products }, (_, k): Product => ({ id: `p${k}`, name: word(24), mark: MARKS[0], tint: TINTS[0], options: Object.fromEntries(Array.from({ length: 6 }, () => [told(24), Array.from({ length: 8 }, () => word(24))])) })),
    faults: Array.from({ length: 12 }, () => told(80)),
    ordinary: Array.from({ length: 12 }, () => told(80)),
    areas: { orders: area('orders'), inspect: area('inspect'), arm: { ...area('arm'), at: 'a', places: word(4) }, compute: area('compute'), assistant: area('assistant') },
  };
}
