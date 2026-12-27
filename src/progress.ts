// Where somebody stands in their lessons, kept in one place: the lessons done, by their lines in the index (kept for the whole app),
// the files whose answers were right, and those that were right until their code changed as it shipped (both kept with each part, as its
// code is); how many hints of each file were opened (with each part too); and which lessons that ship they were given, or left as they were
// offered (docs/decisions/0041, for the whole app too). Everything that reads or writes any of them goes through here, so that there is one
// writer of each. Each list is written whole, and what windows changed at once is put together where it is kept (`bothProgress`, by
// shared.ts): what each put in is in, and what each took out is out. Pure but for the store it is given.

/** What a store keeps: text by name, as `Kept` and a part's own store both are. */
export interface Store {
  read(key: string): string | null;
  write(key: string, value: string): void;
}

/** The lessons done, by their lines in the index. */
export const DONE = 'moonforge.done';
/** The files whose answers were right, in a part's own store. */
export const RIGHT = 'moonforge.right';
/** The files that were right until their code changed as it shipped, in a part's own store: said until they are right again. */
export const AGAIN = 'moonforge.again';
/** The lessons that ship and were ever given to them, by their ids: one of these that stands nowhere is one they took away. Nothing is kept
 *  of it until the app first starts with the courses known (docs/decisions/0041). */
export const HAD = 'moonforge.lessons.had';
/** The new lessons they answered Not now to, by their ids. */
export const LEFT = 'moonforge.lessons.left';
/** Whether it is the name of one of the lists, `moonforge.right` and `moonforge.again` in any part's store. */
export const isProgress = (key: string): boolean => /^moonforge\.(?:done|lessons\.(?:had|left)|(?:p\.[^.]+\.)?(?:right|again))$/.test(key);

const names = (kept: string | null): Set<string> => {
  try {
    const all = JSON.parse(kept ?? '[]') as unknown;
    return new Set(Array.isArray(all) ? all.filter((one): one is string => typeof one === 'string') : []);
  } catch {
    return new Set();
  }
};
/** The lessons kept as done, read as they were written; none where nothing is, or nothing that can be read. */
export const doneIn = names;
/** The files whose answers were right, read as they were written; none where nothing is, or nothing that can be read. */
export const rightIn = names;
/** The lessons given to them, or left, read as they were written; none where nothing is, or nothing that can be read. */
export const lessonsKept = names;
/** The files of a part that are to be answered again, since their code changed after they were right. One that is right is not among them,
 *  also where another window has written the one list and not yet the other. */
export function againOf(store: Pick<Store, 'read'>): Set<string> {
  const again = names(store.read(AGAIN));
  if (again.size) for (const one of names(store.read(RIGHT))) again.delete(one);
  return again;
}

/**
 * A list that two windows changed at once: `theirs`, which is kept, with what this window put in and without what it took out. `known` is
 * each list this window knows was kept, or sent and had no answer to. Any of those may have been written, so what one of them has and
 * `mine` has not was taken out here, and what one of them has not and `mine` has was put in here. The two always fit together.
 */
export function bothProgress(known: readonly (string | null)[], mine: string | null, theirs: string): string {
  const [was, now, there] = [known.map(names), names(mine), names(theirs)];
  const all = new Set([...there].filter((one) => now.has(one) || !was.some((each) => each.has(one))));
  for (const one of now) if (was.some((each) => !each.has(one))) all.add(one);
  // Where it comes to what is kept, it is that very text, and there is nothing to write.
  return all.size === there.size && [...all].every((one) => there.has(one)) ? theirs : JSON.stringify([...all]);
}

const added = (store: Store, key: string, more: readonly string[]): void => {
  const was = names(store.read(key));
  const now = more.filter((one) => !was.has(one));
  if (now.length) store.write(key, JSON.stringify([...was, ...now]));
};
const taken = (store: Store, key: string, less: readonly string[]): void => {
  const was = names(store.read(key));
  if (less.some((one) => was.has(one))) store.write(key, JSON.stringify([...was].filter((one) => !less.includes(one))));
};
/** Lessons marked done, by their lines, and kept so: a lesson done stays done. */
export const markDone = (store: Store, ...lines: readonly string[]): void => added(store, DONE, lines);
/** Lessons said to have been given to them, or no longer: `on` is false where the press that put them in is undone. */
export const noteHad = (store: Store, lessons: readonly string[], on = true): void => (on ? added : taken)(store, HAD, lessons);
/** Lessons said to be left as they were offered, or no longer. */
export const noteLeft = (store: Store, lessons: readonly string[], on = true): void => (on ? added : taken)(store, LEFT, lessons);
/** Files whose answers were right, kept so in their part's store; none of them is to be answered again. */
export function markRight(store: Store, ...files: readonly string[]): void {
  added(store, RIGHT, files);
  taken(store, AGAIN, files);
}
/** Files no longer right, kept so, with nothing said of why. */
export const unmarkRight = (store: Store, ...files: readonly string[]): void => taken(store, RIGHT, files);
/** Files that were right and are no longer, since their code changed as it shipped: kept so, to be said until they are right again. Why is
 *  written first, so that no mark goes without it. */
export function askAgain(store: Store, ...files: readonly string[]): void {
  added(store, AGAIN, files);
  unmarkRight(store, ...files);
}
/** How many hints of a file were opened, in a part's own store: a number under each file's id. */
const HINTS = 'moonforge.hints.';
/** Whether it is the name of one of those. */
export const isHints = (key: string): boolean => key.startsWith(HINTS);
/** How many hints of a file were opened; 0 where none was, or nothing that can be read. */
export function hintsOpened(store: Pick<Store, 'read'>, file: string): number {
  const n = Number(store.read(HINTS + file));
  return Number.isInteger(n) && n > 0 ? n : 0;
}
/** That so many hints of a file are open, kept so. */
export function noteHints(store: Store, file: string, n: number): void {
  if (n !== hintsOpened(store, file)) store.write(HINTS + file, String(n));
}
/** Where what is done of lessons is marked in one part: its own store, and the line each lesson of it has among those done, by its words. */
export interface Marked {
  store: Store;
  line: (lesson: string) => string;
}
/** What was done of things goes with them from one part to another: which lessons are done, which files are right and which are to be
 *  answered again, and how many hints of each were opened. `ids` are all the components that go, and `whole` is where the lessons done are
 *  kept. A file to be answered again is so where it comes too, whatever was right there before. Each is written where it goes before it is
 *  taken from where it was. */
export function carryMarks(whole: Store, from: Marked, to: Marked, ids: readonly string[]): void {
  const [right, again] = [rightIn(from.store.read(RIGHT)), againOf(from.store)];
  markRight(to.store, ...ids.filter((one) => right.has(one)));
  askAgain(to.store, ...ids.filter((one) => again.has(one)));
  const lines = new Map(ids.map((one) => [from.line(one), to.line(one)]));
  renamedIn(whole, DONE, (one) => lines.get(one) ?? one);
  for (const key of [RIGHT, AGAIN]) taken(from.store, key, ids);
  for (const one of ids) {
    noteHints(to.store, one, Math.max(hintsOpened(to.store, one), hintsOpened(from.store, one)));
    noteHints(from.store, one, 0);
  }
}
/** What is kept of a list said under other names, each given its new one by `named`: as a step's old name is carried to its new one. */
export function renamedIn(store: Store, key: typeof DONE | typeof RIGHT | typeof AGAIN, named: (one: string) => string): void {
  const was = [...names(store.read(key))];
  const now = [...new Set(was.map(named))];
  if (JSON.stringify(now) !== JSON.stringify(was)) store.write(key, JSON.stringify(now));
}
