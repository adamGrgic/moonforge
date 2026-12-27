// What moves in the hall, and where (docs/factory.md, part 5): the marks of a minute, each at its place in tiles, from the layout and the
// state of the shift. The hall itself stands still and is drawn once; only these are drawn again, once for each step. Pure.

import type { Mark, Shape, Tint } from './file.ts';
import type { Box, Hall } from './lay.ts';
import { inBox, MOST } from './lay.ts';
import { roleStep } from './measured.ts';
import type { Order, Shift } from './model.ts';
import { FIGURES } from './model.ts';
import { AGAIN, comesLater, LATER, machineSaid } from './says.ts';
import type { Made } from './shift.ts';
import type { HallNow } from './stand.ts';

/** The least a tile is, in pixels: under it the names could not be read, and a hall with less room than it takes scrolls in its own box. And
 *  the most, past which a hall is only larger and says no more. */
export const TILE = { least: 10.5, most: 22 } as const;
/** How large a tile is in this much room: in whole pixels from 12 on, and under that in quarters, so that as little as can be is lost. */
export function tileIn(width: number, height: number, high: number): number {
  const fits = Math.min(TILE.most, width / MOST.wide, height / high);
  return fits >= 12 ? Math.floor(fits) : Math.max(TILE.least, Math.floor(fits * 4) / 4);
}
/** The size of the names, in pixels, at a tile of `t`: as high as a tile, and never so small that they cannot be read. */
export const typeAt = (t: number): number => Math.max(11, Math.min(t, 15));

/** Something that moves: an order that waits, or what is made for one on the line, at the gate or at the dock. */
export interface Moving {
  /** The same for one thing from step to step, so that it is seen to move. It is never shown: no mark in the hall is a lesson's order. */
  key: number;
  /** Its middle, in tiles. */
  x: number;
  y: number;
  mark: Mark;
  tint: Tint | null;
  /** How your reader misread it, where it did and nobody put it right. */
  misread: 'wrong' | 'unlisted' | null;
  /** The short mark over it: called, held back, or left with a fault that is counted. */
  tick: 'called' | 'held' | 'left' | null;
}

const middle = ({ x, w }: Box): number => x + w / 2;
/** How many of the orders that wait are drawn; the rest are said by their number. */
export const WAITING = 10;

/** The marks of a minute, and how many more orders wait than are drawn. */
export function movingOf(hall: Hall, { file, roles }: HallNow, { lit }: Pick<Made, 'lit'>, state: Shift): { all: Moving[]; more: number } {
  const product = file.products.find((one) => one.name === state.product) ?? file.products[0]!;
  const [material] = file.materials;
  const lights = (light: string) => lit.some((id) => roleStep(roles, id)?.lights?.includes(light));
  const countsFaults = lights('with a fault') && lights('faults that left');
  const misreadOf = ({ reading, asked }: Order): Moving['misread'] => (asked || reading === 'right' ? null : reading);
  const { y } = hall.line;

  const waits = state.desk.slice(0, WAITING).map((one, at): Moving => ({ key: one.number, x: hall.desk.x + at + 0.5, y: hall.desk.y + 0.5, mark: 'square', tint: null, misread: null, tick: null }));
  // Those at one station stand side by side, in the middle of it.
  const at = (one: { minutes: number }) => Math.min(hall.stations.length - 1, Math.floor(one.minutes / FIGURES.station));
  const line = hall.stations.flatMap(({ box }, station) => {
    const here = state.line.filter((one) => at(one) === station);
    const last = station === hall.stations.length - 1;
    const looks = last || !material ? product : material;
    return here.map((one, k): Moving => ({ key: one.number, x: middle(box) + (k - (here.length - 1) / 2) * 1.2, y, mark: looks.mark, tint: looks.tint, misread: misreadOf(one), tick: null }));
  });
  const gate = hall.areas.find((one) => one.id === 'inspect')!.machine;
  const tickOf = (one: Order): Moving['tick'] => (one.held ? 'held' : countsFaults && one.faulty ? 'left' : one.called ? 'called' : null);
  // What the gate did to a thing is seen at the gate, in the minute it did it. All else has gone through it by then.
  const atGate = (one: Order) => tickOf(one) === 'held' || tickOf(one) === 'called';
  const beside = (all: readonly Order[], box: Box) =>
    all.map((one, k): Moving => ({ key: one.number, x: middle(box) + (k - (all.length - 1) / 2) * 1.2, y, mark: product.mark, tint: product.tint, misread: misreadOf(one), tick: tickOf(one) }));
  const through = [...beside(state.gate.filter(atGate), gate), ...beside(state.gate.filter((one) => !atGate(one)), hall.dock)];
  return { all: [...waits, ...line, ...through], more: Math.max(0, state.desk.length - WAITING) };
}

/** Whether a new step's marks glide to their places: one step on, while the page moves at all. Else they are there at once. */
export const glides = (from: number | null, to: number, calm: boolean): boolean => !calm && from !== null && to === from + 1;

/** A mark drawn round nothing, six pixels across. */
export const MARK_PATHS: Readonly<Record<Mark, string>> = {
  square: 'M-3 -3h6v6h-6z',
  dot: 'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0z',
  ring: 'M-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0zM-1.2 0a1.2 1.2 0 1 1 2.4 0a1.2 1.2 0 1 1 -2.4 0z',
  bar: 'M-3 -1.5h6v3h-6z',
  diamond: 'M0 -3.6l3.6 3.6l-3.6 3.6l-3.6 -3.6z',
};

/** A sign for each shape a machine may have, in hairlines on a square of 16. */
export const SHAPE_PATHS: Readonly<Record<Shape, string>> = {
  press: 'M3 2.5h10M8 2.5v5M4.5 7.5h7M3 13.5h10',
  cell: 'M2.5 2.5h11v11h-11zM8 2.5v11M2.5 8h11',
  booth: 'M2.5 13.5v-9l5.5 -2l5.5 2v9M5.5 13.5v-5h5v5',
  belt: 'M4 6h8a2 2 0 0 1 0 4h-8a2 2 0 0 1 0 -4M4.5 13.5h7',
  tank: 'M3.5 4.5a4.5 2 0 0 1 9 0v7a4.5 2 0 0 1 -9 0zM3.5 4.5a4.5 2 0 0 0 9 0',
  drum: 'M2.5 8a5.5 5.5 0 1 0 11 0a5.5 5.5 0 1 0 -11 0M8 2.5v11',
  rack: 'M3.5 2.5v11M12.5 2.5v11M3.5 5h9M3.5 8.5h9M3.5 12h9',
  desk: 'M2.5 6h11M4 6v7.5M12 6v7.5M6 3.5h4',
  gate: 'M3.5 13.5v-11M12.5 13.5v-11M3.5 5h9',
  bay: 'M2.5 2.5v11h11v-11',
  arm: 'M4 13.5h5M6.5 13.5l-2 -6l6 -4l2.5 3',
  room: 'M2.5 2.5h11v11h-4M6.5 13.5h-4v-11',
  cabinet: 'M4 2.5h8v11h-8zM4 8h8M7 5.5h2M7 10.5h2',
  screen: 'M2.5 3.5h11v7h-11zM6 13.5h4M8 10.5v3',
  track: 'M2.5 5.5h11M2.5 10.5h11M5 5.5v5M8 5.5v5M11 5.5v5',
};

/** The signs beside a mark, on a square of 8 round nothing: how your reader misread it, under it, and what the gate did, over it. */
export const SIGN_PATHS = {
  wrong: 'M-2.5 -2.5l5 5M2.5 -2.5l-5 5',
  unlisted: 'M-1.9 -1.4a1.9 1.9 0 1 1 2.8 1.6q-.9 .5 -.9 1.3M0 3.2v.4',
  called: 'M0 -3v6',
  held: 'M-3 0h6',
  left: 'M0 -2.8l3 5.2h-6z',
} as const;

// ——— What stands still ———

/** One thing of the hall as it is drawn: an SVG element with its attributes, and its words where it is a text. Nothing of a factory file is
 *  ever written as markup: a name is a text's words, and nothing else. */
export interface Drawn {
  tag: 'rect' | 'path' | 'text';
  at: Record<string, string | number>;
  text?: string;
}

/** The hall as it stands, at a tile of `t` pixels (part 5's table): a machine with no step lit is a dashed outline and its name faint; a step
 *  lit has its fitting in the area's tint and a square pip on the machine's edge; one to be measured again has both in outline, and says so;
 *  and an area not in this version is an outline that says that. `marked` is the step Continue goes to. */
export function floorOf(hall: Hall, now: HallNow, t: number, marked: string | null): Drawn[] {
  const { file } = now;
  const all: Drawn[] = [];
  const px = (tiles: number) => Math.round(tiles * t);
  /** A box in hairlines, sharp on whole pixels and a half. */
  const rect = ({ x, y, w, h }: Box, name: string, more: Drawn['at'] = {}, inset = 0) =>
    void all.push({ tag: 'rect', at: { class: name, x: px(x) + inset + 0.5, y: px(y) + inset + 0.5, width: px(w) - 2 * inset - 1, height: px(h) - 2 * inset - 1, ...more } });
  const words = (lines: readonly string[], { x, y, w }: Box, name: string, middled = false) =>
    lines.forEach((text, k) => all.push({ tag: 'text', at: { class: middled ? `${name} is-middled` : name, x: px(middled ? x + w / 2 : x), y: px(y + k + 0.8) }, text }));
  const sign = (shape: Shape, tint: Tint, cx: number, top: number, size: number, name = 'hall-sign') =>
    void all.push({ tag: 'path', at: { class: name, 'data-tint': tint, d: SHAPE_PATHS[shape], transform: `translate(${px(cx) - Math.round((size * t) / 2)} ${px(top)}) scale(${(size * t) / 16})` } });

  rect({ x: 0, y: 0, w: hall.wide, h: hall.high }, 'hall-wall');
  all.push({ tag: 'path', at: { class: 'hall-line', d: `M${px(hall.line.from)} ${px(hall.line.y)}H${px(hall.line.to)}` } });
  for (const [box, name] of [[hall.entrance, 'In'], [hall.dock, 'Out']] as const) {
    rect(box, 'hall-box');
    words([name], box, 'hall-name is-quiet', true);
  }
  hall.stations.forEach(({ box, name }, k) => {
    const { shape, tint } = file.line[k]!;
    rect(box, 'hall-box');
    sign(shape, tint, box.x + box.w / 2, box.y + 0.15, 1.5);
    all.push({ tag: 'path', at: { class: 'hall-lead', d: `M${px(box.x + box.w / 2) + 0.5} ${px(name.box.y + name.lines.length) + 1}V${px(box.y)}` } });
    words(name.lines, name.box, 'hall-name', true);
  });
  hall.materials.forEach(({ mark, name }, k) => {
    const { mark: looks, tint } = file.materials[k]!;
    all.push({ tag: 'path', at: { class: 'hall-mark', 'data-tint': tint, d: MARK_PATHS[looks], transform: `translate(${px(mark.x + 0.5)} ${px(mark.y + 0.5)})` } });
    words(name.lines, name.box, 'hall-name is-quiet');
  });

  for (const { id, machine, steps, name, note } of hall.areas) {
    const { shape, tint } = file.areas[id]!;
    const said = machineSaid(now, id);
    const later = comesLater(now, id);
    const built = said.filter((one) => one.how === 'lit' || one.how === 'again');
    rect(machine, `hall-machine${later ? ' is-later' : built.length ? '' : ' is-dark'}`, { 'data-area': id });
    // The gate has the line through its middle: its sign stands over that.
    if (!built.length) sign(shape, tint, machine.x + machine.w / 2, id === 'inspect' ? machine.y + 0.25 : machine.y + (machine.h - 1.6) / 2, 1.6, 'hall-sign is-faint');
    for (const { id: step, box } of steps) {
      const key = `${id}.${step}`;
      const how = said.find((one) => one.step === key)?.how;
      const lies = { 'data-tint': tint, 'data-step': key };
      if (how === 'lit' || how === 'again') {
        rect(box, how === 'lit' ? 'hall-fitting' : 'hall-fitting is-again', lies, 3);
        // On the machine's edge, the upper or the lower, whichever the fitting is at.
        const edge = box.y === machine.y ? machine.y : box.y + box.h;
        all.push({ tag: 'rect', at: { class: how === 'lit' ? 'hall-pip' : 'hall-pip is-again', ...lies, x: px(box.x + box.w / 2) - 2.5, y: px(edge) - 2.5, width: 5, height: 5 } });
      }
      if (key === marked) rect(box, 'hall-next', { 'data-step': key }, 1);
    }
    words(name.lines, name.box, built.length ? 'hall-name' : 'hall-name is-faint');
    const says = later ? LATER : built.some((one) => one.how === 'again') ? AGAIN : null;
    if (says) words(inBox(says, note), note, later ? 'hall-note is-faint' : 'hall-note');
  }

  for (const { benches, name } of hall.own) {
    for (const bench of benches) rect(bench, 'hall-bench');
    words(name.lines, name.box, 'hall-name is-quiet');
  }
  if (hall.more) words(hall.more.lines, hall.more.box, 'hall-name is-quiet');
  return all;
}
