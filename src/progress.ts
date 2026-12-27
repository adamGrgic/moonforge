// Where somebody stands in their lessons, kept in one place: the lessons done, by their lines in the index (kept for the whole app),
// the files whose answers were right, and those that were right until their code changed as it shipped (both kept with each part, as its
// code is). Everything that reads or writes any of them goes through here, so that there is one writer of each. Each is written whole, and
// what windows changed at once is put together where it is kept (`bothProgress`, by shared.ts): what each put in is in, and what each took
// out is out. Pure but for the store it is given.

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
/** Whether it is the name of one of the lists, `moonforge.right` and `moonforge.again` in any part's store. */
export const isProgress = (key: string): boolean => /^moonforge\.(?:done|(?:p\.[^.]+\.)?(?:right|again))$/.test(key);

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
/** What is kept of a list said under other names, each given its new one by `named`: as a step's old name is carried to its new one. */
export function renamedIn(store: Store, key: typeof DONE | typeof RIGHT | typeof AGAIN, named: (one: string) => string): void {
  const was = [...names(store.read(key))];
  const now = [...new Set(was.map(named))];
  if (JSON.stringify(now) !== JSON.stringify(was)) store.write(key, JSON.stringify(now));
}
