// The height of the line on how a program ran. "Running…" takes one row where the line before it took two or three: while a program runs the
// line keeps the height it had, so that nothing under it moves, and takes the height of its new words once the run is over. Pure.

export interface Held {
  /** The file the line is of. */
  of: string;
  busy: boolean;
  /** The height it is held to, in pixels; null where it is as high as its words. */
  height: number | null;
}

/** How the line is held now. `drawn` measures it as it still stands on the page, and is asked once, as a run begins. A line that was of
 *  another file, or was not there before the run, has no height to keep. */
export function heldOf(was: Held | null, of: string, busy: boolean, drawn: () => number | null): Held {
  if (!busy || was?.of !== of) return { of, busy, height: null };
  return was.busy ? was : { of, busy, height: drawn() };
}
