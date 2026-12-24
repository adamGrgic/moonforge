// Where somebody stands in their lessons, kept in one place: the lessons done, by their lines in the index (kept for the whole app),
// and the files whose answers were right (kept with each part, as its code is). Everything that reads or writes either goes through
// here, so that there is one writer of each. Pure but for the store it is given.

/** What a store keeps: text by name, as `Kept` and a part's own store both are. */
export interface Store {
  read(key: string): string | null;
  write(key: string, value: string): void;
}

/** The lessons done, by their lines in the index. */
export const DONE = 'moonforge.done';
/** The files whose answers were right, in a part's own store. */
export const RIGHT = 'moonforge.right';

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

const added = (store: Store, key: string, more: readonly string[]): void => {
  const was = names(store.read(key));
  const now = more.filter((one) => !was.has(one));
  if (now.length) store.write(key, JSON.stringify([...was, ...now]));
};
/** Lessons marked done, by their lines, and kept so: a lesson done stays done. */
export const markDone = (store: Store, ...lines: readonly string[]): void => added(store, DONE, lines);
/** Files whose answers were right, kept so in their part's store. */
export const markRight = (store: Store, ...files: readonly string[]): void => added(store, RIGHT, files);
