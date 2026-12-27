// Which lines of what a step printed are folded into one. A step that goes on from the one above has that step's code before its own, so it
// prints that step's lines again before its own: those are folded, and its own are seen first. It is only how it is drawn: what is kept of
// the run stays whole. Pure.

/** The fewest lines that are folded: fewer are read faster than a line that stands for them. */
export const FEWEST = 4;

export interface Folded {
  /** The lines that are as in the step above, and how many. */
  same: string;
  lines: number;
  /** All that follows them, from the first line that differs. */
  rest: string;
}

/**
 * What is folded of `words`, what a step printed, where `above` is what the step above printed when it was last run; null for a step that
 * goes on from none, or from one that was not run. Whole lines are compared, from the first on, up to the first that differs. Null where
 * nothing is folded: too few lines are the same, or nothing would be left to see under them.
 */
export function foldedOf(words: string, above: string | null): Folded | null {
  if (above === null) return null;
  const [own, theirs] = [words.split('\n'), above.split('\n')];
  const differs = own.findIndex((line, at) => line !== theirs[at]);
  // Where none differs, all it printed is as above, and nothing is its own.
  if (differs < FEWEST) return null;
  const rest = own.slice(differs).join('\n');
  return rest.trim() ? { same: own.slice(0, differs).join('\n'), lines: differs, rest } : null;
}

/** What the line that stands for them says. */
export const foldedSaid = ({ lines }: Pick<Folded, 'lines'>): string => `As in the step above: ${lines.toLocaleString('en')} lines`;
