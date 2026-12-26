// What the app's tests take from courses.mjs, said for the type checker: the script is plain JavaScript, and is run as it is.
import type { ProgramLab } from '../src/labs.ts';

/** A course's file read: its part, with its lessons. */
export function partOf(text: string, named: string): { part: { id: string; name: string; lessons: ProgramLab[] } };
/** Every part in these folders. A test says itself which of a part it reads. */
export function partsIn(folders: readonly string[]): unknown[];
/** The courses as the app is given them, read by `packsOf`. */
export function packed(parts: readonly unknown[], gives?: object, earlier?: object): unknown;
