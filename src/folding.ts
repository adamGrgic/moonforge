// The index's folds in motion: the lines under a branch grow from nothing as it unfolds, and shrink to nothing before it folds, so the
// lines below it move with them rather than jump. In the kit's durations and curves (its motion tokens, set on the root in app.css),
// and at once with calm motion or at the flat tier, as everything that moves in the kit is.

import { durationsOf } from '../../moonglass/src/core/presence.ts';
import { motionNow } from '../../moonglass/src/preact/index.ts';

const token = (name: string): string => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const still = (): boolean => {
  const motion = motionNow();
  return motion.calm || motion.tier === 'flat';
};

/** The lines drawn under a branch's line: those after it that are deeper than it, up to the first that is not. */
export function linesUnder(root: Element, id: string): HTMLElement[] {
  const line = root.querySelector<HTMLElement>(`[data-line="${CSS.escape(id)}"]`);
  if (!line) return [];
  const level = Number(line.getAttribute('aria-level') ?? 0);
  const under: HTMLElement[] = [];
  for (let next = line.nextElementSibling; next instanceof HTMLElement; next = next.nextElementSibling) {
    if (Number(next.getAttribute('aria-level') ?? 0) <= level) break;
    under.push(next);
  }
  return under;
}

/** Each line from nothing to its height, or the other way, clipped as it goes: the animations, and when they have all ended. */
function moved(lines: readonly HTMLElement[], coming: boolean): { all: Animation[]; ended: Promise<unknown> } {
  // The tokens as the kit reads them: a browser may give a time in seconds, `.26s`, as well as in milliseconds.
  const durations = durationsOf(token('--mg-motion-enter'), token('--mg-motion-leave'));
  const duration = coming ? durations.enter : durations.leave;
  const easing = token(coming ? '--mg-motion-ease-enter' : '--mg-motion-ease-leave') || 'ease';
  const all = lines.map((line) => {
    const height = `${line.getBoundingClientRect().height || line.offsetHeight}px`;
    const frames = [
      { height: '0px', opacity: 0, overflow: 'hidden' },
      { height, opacity: 1, overflow: 'hidden' },
    ];
    return line.animate(coming ? frames : [...frames].reverse(), { duration, easing, fill: coming ? 'none' : 'forwards' });
  });
  return { all, ended: Promise.all(all.map((one) => one.finished.catch(() => undefined))) };
}

/** Folds the branches after their lines have shrunk away; at once where nothing moves or nothing is drawn under them. */
export function shrinkThen(root: Element | null, ids: readonly string[], fold: () => void): void {
  const lines = root ? ids.flatMap((id) => linesUnder(root, id)) : [];
  if (still() || !lines.length) return fold();
  // A shrink holds its lines at nothing till they go; any still drawn after the fold (unfolded again meanwhile) are let go of it.
  const shrinking = moved(lines, false);
  void shrinking.ended.then(() => {
    fold();
    requestAnimationFrame(() => shrinking.all.forEach((one) => one.cancel()));
  });
}

/** The lines just drawn under branches unfolded grow in; called before the browser paints them. */
export function grow(root: Element | null, ids: readonly string[]): void {
  if (!root || still()) return;
  const lines = ids.flatMap((id) => linesUnder(root, id));
  if (lines.length) moved(lines, true);
}
