// Where somebody stands in their lessons, kept in one place: the lessons done, by their lines in the index (kept for the whole app),
// and the files whose answers were right (kept with each part, as its code is). Everything that reads or writes either goes through
// here, so that there is one writer of each. Each is written whole, and what windows changed at once is put together where it is kept
// (`bothProgress`, by shared.ts): what each put in is in, and what each took out is out. Pure but for the store it is given.

/** What a store keeps: text by name, as `Kept` and a part's own store both are. */
export interface Store {
  read(key: string): string | null;
  write(key: string, value: string): void;
}

/** The lessons done, by their lines in the index. */
export const DONE = 'moonforge.done';
/** The files whose answers were right, in a part's own store. */
export const RIGHT = 'moonforge.right';
/** Whether it is the name of either list, `moonforge.right` in any part's store. */
export const isProgress = (key: string): boolean => /^moonforge\.(?:done|(?:p\.[^.]+\.)?right)$/.test(key);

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
/** Lessons marked done, by their lines, and kept so: a lesson done stays done. */
export const markDone = (store: Store, ...lines: readonly string[]): void => added(store, DONE, lines);
/** Files whose answers were right, kept so in their part's store. */
export const markRight = (store: Store, ...files: readonly string[]): void => added(store, RIGHT, files);
/** Files no longer right, kept so: a step whose code changed as it shipped is to be answered again. */
export function unmarkRight(store: Store, ...files: readonly string[]): void {
  const was = names(store.read(RIGHT));
  if (files.some((one) => was.has(one))) store.write(RIGHT, JSON.stringify([...was].filter((one) => !files.includes(one))));
}
/** What is kept of either said under other names, each given its new one by `named`: as a step's old name is carried to its new one. */
export function renamedIn(store: Store, key: typeof DONE | typeof RIGHT, named: (one: string) => string): void {
  const was = [...names(store.read(key))];
  const now = [...new Set(was.map(named))];
  if (JSON.stringify(now) !== JSON.stringify(was)) store.write(key, JSON.stringify(now));
}
