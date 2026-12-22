// Moonforge's id was `pluto` from decision 0017 to decision 0019, and `moonforge` before and after. What a browser or the window kept
// under `pluto`, the layout among it, is kept under `moonforge` again, by one rename each as the page starts: kept here so that what was
// made then is not left where nothing reads it. What was kept under `moonforge` and never moved is read as it is. The server carries
// its own files the same way (`--was`). It goes once nobody can still have anything kept under the old id.

/** The few things of a `Storage` this needs. */
export interface Named {
  readonly length: number;
  key(at: number): string | null;
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const WAS = 'pluto';

/** The name a kept name of the old id has now, or null where it is none of the old id's. */
export const renamed = (key: string, id: string): string | null => {
  if (key.startsWith(`${WAS}.`)) return `${id}${key.slice(WAS.length)}`;
  const kit = `moonglass.template.${WAS}.`;
  return key.startsWith(kit) ? `moonglass.template.${id}.${key.slice(kit.length)}` : null;
};

/** Each of the old id's names given the new one's, where the new one has none yet; how many were. */
export function carry(storage: Named, id: string): number {
  const all = Array.from({ length: storage.length }, (_, at) => storage.key(at)).filter((one): one is string => one !== null);
  let carried = 0;
  for (const key of all) {
    const to = renamed(key, id);
    const value = storage.getItem(key);
    if (to === null || value === null || storage.getItem(to) !== null) continue;
    storage.setItem(to, value);
    storage.removeItem(key);
    carried += 1;
  }
  return carried;
}

/** In this browser or window, where it keeps anything. */
export function carryHere(id: string): void {
  try {
    carry(window.localStorage, id);
  } catch {
    /* it keeps nothing here, so there is nothing to carry */
  }
}
