// For the tests alone: a small factory with two lessons of its own, in a store of its own, so that no test leans on the words of a lesson
// that ships or on a file of the package. The app never reads this.

import { readFileSync } from 'node:fs';
import type { ProgramLab } from '../labs.ts';
import { lineOf } from '../dropping.ts';
import type { Part, Workspace } from '../places.ts';
import { keptIn } from '../places.ts';
import { markDone } from '../progress.ts';
import type { Shared } from '../shared.ts';
import { SETS, teach, Tree } from '../tree.ts';
import type { HallFile, Roles } from './file.ts';
import type { By } from './measured.ts';
import { boundTo, givenFor, measuredOf } from './measured.ts';
import type { Result } from './results.ts';
import { Standings } from './stand.ts';

/** The car factory, as docs/factory.md has it whole. */
export const CAR = JSON.parse(/### The car factory, whole\s+```json\n([\s\S]*?)\n```/.exec(readFileSync(new URL('../../docs/factory.md', import.meta.url), 'utf8'))![1]!) as HallFile;

/** Another factory, which shares no name with the car one: some of its stations' names are one line long over the floor, and some two. */
export const PIPE: HallFile = {
  hall: 1,
  name: 'A pipe factory',
  makes: 'pipes',
  says: 'Strip comes in at one end and pipes leave at the other.',
  words: { product: 'pipe', products: 'pipes', order: 'site request', orders: 'site requests', fault: 'defect', faults: 'defects', worker: 'mill hand', workers: 'mill hands' },
  materials: [{ id: 'strip', name: 'Steel strip', mark: 'bar', tint: 'grey' }, { id: 'rings', name: 'Box of couplings', mark: 'ring', tint: 'teal' }],
  line: [
    { id: 'roll', name: 'Forming rolls', does: 'bend the strip into a tube', shape: 'drum', tint: 'orange' },
    { id: 'seam', name: 'Long seam welding line', does: 'closes the seam', shape: 'cell', tint: 'red' },
    { id: 'cut', name: 'Saw', does: 'cuts the tube to its length', shape: 'press', tint: 'grey' },
    { id: 'thread', name: 'End threading and facing', does: 'cuts a thread on both ends', shape: 'drum', tint: 'violet' },
    { id: 'coat', name: 'Coating bath', does: 'coats the tube', shape: 'tank', tint: 'blue' },
    { id: 'couple', name: 'Coupling station by hand', does: 'puts a coupling on one end', shape: 'belt', tint: 'green' },
  ],
  products: [
    { id: 'water', name: 'Water main', mark: 'bar', tint: 'blue', options: { coat: ['Zinc', 'Epoxy', 'Bare'], end: ['Threaded', 'Plain'] } },
    { id: 'gas', name: 'Gas riser', mark: 'bar', tint: 'yellow', options: { coat: ['Zinc', 'Epoxy'], end: ['Threaded', 'Welded'] } },
  ],
  faults: ['A pinhole in the seam', 'A thread cut too short'],
  ordinary: ['Oil on the thread', 'Chalk on the tube'],
  areas: {
    orders: { name: 'Request desk', does: 'reads each site request', shape: 'desk', tint: 'blue', steps: { read: 'Request reading', check: 'Stock list check', unsure: 'Asking the site', sheet: 'Cut list count' } },
    inspect: { name: 'Pressure test bay', does: 'fills every pipe with water before it leaves', shape: 'bay', tint: 'yellow', steps: { known: 'Pipes tested by hand', score: 'Count of leaks let by', judge: 'Leak finding', gate: 'Setting aside' } },
    arm: { name: 'Coupling arm', does: 'learns by trying how a coupling sits', shape: 'arm', tint: 'teal', at: 'couple', places: 'the coupling', steps: { reward: 'Seat scoring', try: 'Turning and trying', explore: 'Trying another turn', learned: 'Turning on the line' } },
    compute: { name: 'Machine cellar', does: 'runs every model of the mill', shape: 'cabinet', tint: 'violet', steps: { count: 'Counting the work', batch: 'Several together', small: 'Shorter numbers', share: 'Taking turns' } },
    assistant: { name: 'Mill helper', does: 'answers the mill hands', shape: 'screen', tint: 'green', steps: { tools: 'Asking the stock list', handbook: 'Finding the rule', guard: 'Turning away tricks', ask: 'Asking before stopping' } },
  },
};

const outline = (is: string, ...ids: string[]) => ({ is, steps: Object.fromEntries(ids.map((id) => [id, { is: `What ${id} is.` }])) });
export const ROLES: Roles = {
  roles: 1,
  orders: {
    is: 'Reads every order.',
    steps: {
      read: { is: 'What a stand-in reads.', does: 'reads', gives: 'readings', says: 'Of {orders}, it read {wrong} as another option, and {unlisted} as a word that is no option. They cost {tokens} tokens.' },
      check: { is: 'A reading that names no option goes to a person.', does: 'asks', needs: ['read'], gives: 'sorting', says: 'On {orders} it let {missed} of {bad} through, and stopped {stopped} of {good}.' },
      unsure: { is: 'A reading it is unsure of goes to a person.', does: 'asks', needs: ['read'], gives: 'sorting', says: 'On {orders} it let {missed} of {bad} through.' },
      sheet: { is: 'What the line is sent, held to the order.', does: 'counts', needs: ['read'], lights: ['orders misread'] },
    },
  },
  inspect: {
    is: 'Looks over every product.',
    steps: {
      known: { is: 'Products whose answer is known.', does: 'counts', lights: ['with a fault'] },
      score: { is: 'Both ways to be wrong, counted.', does: 'counts', needs: ['known'], lights: ['faults that left', 'good ones held back'] },
      judge: { is: 'Your rule for calling a fault.', does: 'calls', gives: 'sorting', says: 'On {products} it had not seen, it missed {missed} of {bad} faulty ones, and called {stopped} of {good} good ones.' },
      gate: { is: 'What is called is held back.', does: 'holds', needs: ['judge'], gives: 'sorting', says: 'It let {missed} of {bad} go.' },
    },
  },
  arm: { ...outline('Learns by trying.', 'reward', 'try', 'explore', 'learned'), besides: { at: 'the id of the station it works at', places: 'what it puts in place' } },
  compute: outline('Runs every model.', 'count', 'batch', 'small', 'share'),
  assistant: outline('Answers questions.', 'tools', 'handbook', 'guard', 'ask'),
};

const lesson = (id: string, title: string, hall: ProgramLab['hall']): ProgramLab => ({ kind: 'program', id, title, lesson: 'Words.', file: `${id}.py`, start: 'a = 1', tests: 'check("one", a, 1)', ...(hall ? { hall } : {}) });
export const READ = lesson('me-read', '1 · Read an order', { step: 'orders.read', data: 'orders', plain: 300, hard: 100 });
export const JUDGE = lesson('me-judge', '1 · Call a fault', { step: 'inspect.judge', data: 'cars', good: 300, faulty: 100 });
export const COUNTS = lesson('me-known', '2 · Known answers', { step: 'inspect.known', data: 'cars', good: 300, faulty: 100 });
/** Two right answers of the reader: with the second, 15 orders went from a word that is no option to another option, and the sum stayed. */
export const READINGS = { orders: 400, wrong: 40, unlisted: 36, tokens: 38400, first: { colour: 'White', trim: 'Tow bar' } };
export const OTHER = { orders: 400, wrong: 25, unlisted: 51, tokens: 57600, first: { colour: 'Green', trim: 'Tow bar' } };
export const SORTED = { bad: 100, missed: 12, good: 300, stopped: 31 };

const part = (id: string): Part => ({ id, name: `Lessons of ${id}`, begins: id });
/** The workspace of the factory: two projects that are areas, and one of the person's own. */
export const SPACE: Workspace = {
  id: 'works',
  name: 'Factory',
  last: 'orders',
  projects: [
    { id: 'orders', name: '1 · Work orders', parts: [part('works1')], last: 'works1' },
    { id: 'inspect', name: '2 · Inspection', parts: [part('works2')], last: 'works2' },
    { id: 'mine', name: 'My own', parts: [{ id: 'mine1', name: 'Tries', begins: 'empty' }], last: 'mine1' },
  ],
};

/** The hall of a factory in a store of its own, with hands for what a learner does: `finishes` a lesson with what its code came to, and
 *  `writes`. */
export function works(inspect: ProgramLab[] = [JUDGE], file: HallFile = CAR) {
  SETS['works1'] = [READ];
  SETS['works2'] = inspect;
  teach([], true);
  const held = new Map<string, string>();
  const kept: Shared = { read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true };
  const on = { factory: file as HallFile | null, roles: ROLES as Roles | null, trees: 0 };
  const treeOf = (of: Part) => ((on.trees += 1), new Tree(keptIn(kept, of.id), of.begins, true));
  const standings = new Standings({ kept, factory: () => on.factory, roles: () => on.roles, workspaces: () => [SPACE], treeOf });
  const now = () => standings.now();
  const partOf = (lab: ProgramLab) => SPACE.projects.flatMap((one) => one.parts).find((one) => SETS[one.id]?.includes(lab))!;
  const writes = (lab: ProgramLab, code: string) => keptIn(kept, partOf(lab).id).write(`moonforge.code.${lab.id}`, code);
  /** A right Check of the code as it is: what it measured is kept, and the lesson is done. */
  const finishes = (lab: ProgramLab, result: Result | null, by: By = 'person') => {
    const { id } = partOf(lab);
    const own = keptIn(kept, id);
    const code = own.read(`moonforge.code.${lab.id}`) ?? lab.start;
    if (result) own.write(measuredOf(lab.id), JSON.stringify({ v: 1, step: lab.hall!.step, by, at: '2027-01-04T18:02:11Z', result, of: boundTo(code, lab, givenFor(on.factory, lab.file, lab.hall)) }));
    markDone(kept, lineOf(id, treeOf(partOf(lab)).listed().find((one) => one.kind === 'lesson' && one.lab === lab.id)!.id));
  };
  return { held, kept, on, now, writes, finishes };
}
