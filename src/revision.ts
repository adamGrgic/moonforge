// What a text is told by, and what comes of two texts made from one. A write says the revision of the text it was made from; where the
// text that is there has another, the two are put together if they changed different places, and neither is lost if they did not. Pure.
// The app's server works out the same revision (server/src/kept.rs), and both are held to server/tests/revisions.json.

const bytes = new TextEncoder();

/** The revision of a text: sixteen small hexadecimal letters worked out from its bytes, the same for equal texts. It is no secret and
 *  proves nothing of who wrote it. */
export function revisionOf(text: string): string {
  let [one, other] = [0x811c9dc5, 0x9e3779b9];
  for (const byte of bytes.encode(text)) {
    one = Math.imul(one ^ byte, 0x01000193);
    const mixed = other ^ byte;
    other = Math.imul((mixed << 5) | (mixed >>> 27), 0x85ebca6b);
  }
  return [one, other].map((half) => (half >>> 0).toString(16).padStart(8, '0')).join('');
}

/** Lines `at` to `end` of a text, which became `into`. */
interface Change {
  at: number;
  end: number;
  into: readonly string[];
}
/** Above this many pairs of lines the middle of two texts is taken as one change: less is put together then, and nothing is lost. */
const MOST_PAIRS = 4_000_000;

/** What was changed from one text to another, by lines, from the top. */
function changesOf(from: readonly string[], to: readonly string[]): Change[] {
  let top = 0;
  while (top < from.length && top < to.length && from[top] === to[top]) top += 1;
  let [a, b] = [from.length, to.length];
  while (a > top && b > top && from[a - 1] === to[b - 1]) [a, b] = [a - 1, b - 1];
  if (a === top && b === top) return [];
  const [n, m] = [a - top, b - top];
  if (!n || !m || n * m > MOST_PAIRS) return [{ at: top, end: a, into: to.slice(top, b) }];
  // How many lines the rest of the two have in common, from each pair of lines on.
  const wide = m + 1;
  const long = new Uint32Array((n + 1) * wide);
  for (let i = n - 1; i >= 0; i -= 1)
    for (let j = m - 1; j >= 0; j -= 1) long[i * wide + j] = from[top + i] === to[top + j] ? long[(i + 1) * wide + j + 1]! + 1 : Math.max(long[(i + 1) * wide + j]!, long[i * wide + j + 1]!);
  const all: Change[] = [];
  let [i, j] = [0, 0];
  while (i < n || j < m) {
    if (i < n && j < m && from[top + i] === to[top + j]) {
      [i, j] = [i + 1, j + 1];
      continue;
    }
    const [at, first] = [i, j];
    while ((i < n || j < m) && !(i < n && j < m && from[top + i] === to[top + j])) {
      if (j >= m || (i < n && long[(i + 1) * wide + j]! >= long[i * wide + j + 1]!)) i += 1;
      else j += 1;
    }
    all.push({ at: top + at, end: top + i, into: to.slice(top + first, top + j) });
  }
  return all;
}

const same = (one: Change, other: Change) => one.at === other.at && one.end === other.end && one.into.length === other.into.length && one.into.every((line, k) => line === other.into[k]);
/** Whether two changes are of one place: they have a line in common, or both put something in at the same point, where nothing says
 *  which comes first. */
const meet = (one: Change, other: Change) => (one.at < other.end && other.at < one.end) || (one.at === one.end && other.at === other.end && one.at === other.at);

/** Two texts made from one, put together: what each changed, by whole lines. Null where both changed the same place. */
export function bothIn(from: string, mine: string, theirs: string): string | null {
  if (mine === theirs || mine === from) return theirs;
  if (theirs === from) return mine;
  const lines = from.split('\n');
  const [ours, others] = [mine, theirs].map((one) => changesOf(lines, one.split('\n'))) as [Change[], Change[]];
  const out: string[] = [];
  let at = 0;
  for (let i = 0, j = 0; i < ours.length || j < others.length; ) {
    const [one, other] = [ours[i], others[j]];
    let next = one ?? other!;
    if (one && other) {
      if (same(one, other)) j += 1;
      else if (meet(one, other)) return null;
      // At one point, what is put in there stands before the lines that were changed.
      else if (other.at < one.at || (other.at === one.at && other.end === other.at)) next = other;
    }
    if (next === one) i += 1;
    else j += 1;
    out.push(...lines.slice(at, next.at), ...next.into);
    at = next.end;
  }
  return [...out, ...lines.slice(at)].join('\n');
}
