// What is kept, shared by every window the app is open in: a change made in one is heard in the others. The app's server tells them
// (ask/link.ts); with no server it is this browser's own store, which tells its other tabs.

import type { Kept } from '../../moonglass/src/core/kept.ts';

export interface Shared extends Kept {
  /** Hears what another window wrote; what this one writes is not heard. */
  listen?: (heard: (key: string, value: string) => void) => () => void;
}

export const sharedHere = (kept: Kept): Shared => ({
  read: kept.read,
  write: (key, value) => {
    if (kept.read(key) !== value) kept.write(key, value);
  },
  lasting: kept.lasting,
  listen: (heard) => {
    const on = ({ key, newValue }: StorageEvent) => void (key !== null && newValue !== null && heard(key, newValue));
    addEventListener('storage', on);
    return () => removeEventListener('storage', on);
  },
});
