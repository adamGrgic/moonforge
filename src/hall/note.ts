// The note that says what was pressed (docs/factory.md, part 5): where it goes, which is beside its box, whole within what is seen, and
// never over the box; and when it is open. Pure: every place is in pixels of the window, and none of it is measured here.

import type { Box } from './lay.ts';

/** What is left free between a box and its note: the lines round a pressed box, and round one with the keyboard, are drawn in it. */
export const GAP = 8;
/** How far the line of the keyboard reaches out of a box. */
const LINE = 4;

const round = ({ x, y, w, h }: Box, by: number): Box => ({ x: x - by, y: y - by, w: w + 2 * by, h: h + 2 * by });
export const meets = (one: Box, other: Box): boolean => one.x < other.x + other.w && other.x < one.x + one.w && one.y < other.y + other.h && other.y < one.y + one.h;
/** What two boxes have in common; of no size where that is nothing. */
function common(one: Box, other: Box): Box {
  const [x, y] = [Math.max(one.x, other.x), Math.max(one.y, other.y)];
  return { x, y, w: Math.max(0, Math.min(one.x + one.w, other.x + other.w) - x), h: Math.max(0, Math.min(one.y + one.h, other.y + other.h) - y) };
}

/** The place of a note of this size for a box: under it, else to its right, its left or over it, in what is seen of the floor. Where the
 *  floor has no such room it is in what is seen of the pane, with as little of it as can be over what stands round the floor. `keyboard` is
 *  what has the keyboard, where that is another thing: it is left in sight too, wherever both can be. */
export function noteBy(box: Box, size: Pick<Box, 'w' | 'h'>, floor: Box, pane: Box, keyboard: Box | null = null): Box {
  const [middle, right, left] = [box.x + (box.w - size.w) / 2, box.x + box.w + GAP, box.x - GAP - size.w];
  const [under, over] = [box.y + box.h + GAP, box.y - GAP - size.h];
  const lined = keyboard && round(keyboard, LINE);
  const places: [number, number][] = [[middle, under], [right, box.y], [left, box.y], [middle, over]];
  // Beside what has the keyboard as well, where each of those would hide it.
  if (lined) for (const y of [under, over, box.y, lined.y + lined.h, lined.y - size.h]) for (const x of [middle, right, left, lined.x + lined.w, lined.x - size.w]) places.push([x, y]);
  for (const room of [floor, pane]) {
    if (size.w > room.w || size.h > room.h) continue;
    const held = (value: number, least: number, most: number) => Math.max(least, Math.min(value, most));
    const free = places
      .map(([x, y]): Box => ({ ...size, x: held(x, room.x, room.x + room.w - size.w), y: held(y, room.y, room.y + room.h - size.h) }))
      .filter((one) => !meets(one, round(box, GAP - 1)) && !(lined && meets(one, lined)));
    const onFloor = (one: Box) => Math.round(common(one, floor).w * common(one, floor).h);
    if (free.length) return free.reduce((best, one) => (onFloor(one) > onFloor(best) ? one : best));
  }
  if (keyboard) return noteBy(box, size, floor, pane);
  // In a pane with room for neither, it is under the box, where the pane scrolls to it.
  return { ...size, x: Math.max(pane.x, Math.min(middle, pane.x + pane.w - size.w)), y: under };
}

/** The place of the note of a box, or null where the box is out of sight, and its note with it: scrolled out of the floor at either side, or
 *  out of the pane. One partly in sight keeps its note. `floor` is the box the floor scrolls sideways in. */
export function noteFor(box: Box, size: Pick<Box, 'w' | 'h'>, floor: Box, pane: Box, keyboard: Box | null = null): Box | null {
  const seen = common(floor, pane);
  const { w, h } = common(box, seen);
  // Less than a pixel of it is nothing that is seen: a floor is scrolled to parts of one.
  return w < 1 || h < 1 ? null : noteBy(box, size, seen, pane, keyboard);
}

/** The machine whose steps are shown, and the step of it that was asked for; or the place on the line that was pressed. That it is marked is
 *  one thing, and that its note is open another: a note comes only where a person pressed a box. */
export class Picked {
  role: string | null = null;
  step: string | null = null;
  /** A station by its id, or an end of the line. */
  place: string | null = null;
  /** Whether the note of what is marked is open. */
  noted = false;
  /** Whether the hall was opened for it, and is to have the keyboard once it is drawn. */
  wanted = false;
  private readonly heard = new Set<() => void>();
  listen = (heard: () => void): (() => void) => (this.heard.add(heard), () => void this.heard.delete(heard));
  private be(role: string | null, step: string | null, place: string | null, noted: boolean): void {
    [this.role, this.step, this.place, this.noted] = [role, step, place, noted];
    for (const one of this.heard) one();
  }
  /** Marks the machine of a step for a lesson that opened the hall: nobody pressed it, so no note comes. */
  show(role: string, step: string): void {
    this.be(role, step, null, false);
  }
  /** A person pressed a box. Its note comes; where that was open already, the note and the mark go. */
  press(what: 'role' | 'place', id: string): void {
    if (this[what] !== id) this.be(what === 'role' ? id : null, null, what === 'place' ? id : null, true);
    else if (this.noted) this.be(null, null, null, false);
    else this.be(this.role, this.step, this.place, true);
  }
  /** Puts away the note, and once that is away the mark. Says whether there was either. */
  away(): boolean {
    if (this.role === null && this.place === null) return false;
    if (this.noted) this.be(this.role, this.step, this.place, false);
    else this.be(null, null, null, false);
    return true;
  }
  /** Puts an open note away each time the shift begins to play, by whatever began it, and leaves the mark. One opened as it plays stays.
   *  `before` is told first: what goes may have the keyboard. */
  follow(player: { playing(): boolean; listen(heard: () => void): () => void }, before: () => void = () => {}): () => void {
    let played = player.playing();
    return player.listen(() => {
      const was = played;
      played = player.playing();
      if (!played || was || !this.noted) return;
      before();
      this.be(this.role, this.step, this.place, false);
    });
  }
}
