// A shader's check as a course writes it down: what the picture must show at a few places, each a line of its `expect`. Pure.
//
//   at 0.3 -0.8 dark: The floor behind the ball is in its shadow.      a place, x and y from -1 to 1 with y up, and what it shows there
//   at 0 0.5 time 2 lit                                                 the picture at another time than 0 (in seconds)
//   at 0 0 colour 1 0.3 0.3                                             its red, green and blue, each within 0.1 (`within 0.2` widens it)
//   at 0 0 above 0.4 / at 0 0 below 0.2                                 its brightness, the mean of its three lights, from 0 to 1
//   at 0 0 brighter than 0.5 0 / at 0 0 darker than 0.5 0               against another place of the same picture, by 0.05 or more
//
// `lit` is a brightness above 0.25, and `dark` one below 0.1. What stands after `:` is said where the line is not so; else a sentence
// is made of what was wanted and what is there. The lines are looked at in their order, and the first that is not so is said.

import type { Answer, Dots } from '../labs.ts';

export type Wanted =
  | { kind: 'above' | 'below'; than: number }
  | { kind: 'colour'; rgb: [number, number, number]; within: number }
  | { kind: 'brighter' | 'darker'; x: number; y: number };
export interface Looked {
  x: number;
  y: number;
  time: number;
  wanted: Wanted;
  /** Said where it is not so. */
  says?: string;
  /** How it was written, for what is said where it cannot be read. */
  line: string;
}

const LIT = 0.25;
const DARK = 0.1;
const BY = 0.05;
const NUMBER = '(-?\\d+(?:\\.\\d+)?)';

/** The lines read, each a place and what it shows; a line that cannot be read is said, with how it is written. */
export function lookedOf(lines: readonly string[]): Looked[] {
  return lines.map((line) => {
    const [head, ...rest] = line.split(':');
    const says = rest.join(':').trim() || undefined;
    const at = new RegExp(`^at ${NUMBER} ${NUMBER}(?: time ${NUMBER})? (.+)$`).exec(head!.trim());
    if (!at) throw new Error(`"${line}" is no place: write it as "at 0.3 -0.8 dark", "at 0 0 time 2 lit" or "at 0 0 colour 1 0.3 0.3"`);
    const [, x, y, time = '0', what] = at;
    const colour = new RegExp(`^colour ${NUMBER} ${NUMBER} ${NUMBER}(?: within ${NUMBER})?$`).exec(what!);
    const level = new RegExp(`^(above|below) ${NUMBER}$`).exec(what!);
    const other = new RegExp(`^(brighter|darker) than ${NUMBER} ${NUMBER}$`).exec(what!);
    const wanted: Wanted | null =
      what === 'lit' ? { kind: 'above', than: LIT }
      : what === 'dark' ? { kind: 'below', than: DARK }
      : colour ? { kind: 'colour', rgb: [Number(colour[1]), Number(colour[2]), Number(colour[3])], within: Number(colour[4] ?? 0.1) }
      : level ? { kind: level[1] as 'above' | 'below', than: Number(level[2]) }
      : other ? { kind: other[1] as 'brighter' | 'darker', x: Number(other[2]), y: Number(other[3]) }
      : null;
    if (!wanted) throw new Error(`"${line}" does not say what is there: lit, dark, colour r g b, above 0.4, below 0.2, brighter than x y or darker than x y`);
    return { x: Number(x), y: Number(y), time: Number(time), wanted, ...(says ? { says } : {}), line };
  });
}

/** Which dot of a picture of this size a place falls on, the top row first. */
export const dotAt = (size: number, x: number, y: number): number => {
  const on = (one: number) => Math.max(0, Math.min(size - 1, Math.floor(((one + 1) / 2) * size)));
  return on(-y) * size + on(x);
};

/** The times the picture is looked at, 0 among them where any line looks then. */
export const timesOf = (looked: readonly Looked[]): number[] => [...new Set(looked.map((one) => one.time))].sort((a, b) => a - b);

/** The dots each time looks at, for whoever draws only those. */
export function dotsWanted(looked: readonly Looked[], size = 64): Map<number, Set<number>> {
  const wanted = new Map<number, Set<number>>();
  for (const one of looked) {
    const all = wanted.get(one.time) ?? new Set<number>();
    all.add(dotAt(size, one.x, one.y));
    if (one.wanted.kind === 'brighter' || one.wanted.kind === 'darker') all.add(dotAt(size, one.wanted.x, one.wanted.y));
    wanted.set(one.time, all);
  }
  return wanted;
}

const place = (x: number, y: number) => `(${x}, ${y})`.replace(/-/g, '−');
const shown = (n: number) => n.toFixed(2);

/** A check of these lines: given the picture at each time it asks for, whether every place shows what it should. */
export function lookedCheck(looked: readonly Looked[], done?: string): (at: ReadonlyMap<number, Dots>) => Answer {
  return (at) => {
    for (const one of looked) {
      const dots = at.get(one.time);
      if (!dots) return { right: false, says: `There is no picture at ${one.time} seconds to look at.` };
      const dot = dotAt(dots.size, one.x, one.y);
      const bright = dots.bright[dot]!;
      const rgb = [dots.rgb[dot * 3]!, dots.rgb[dot * 3 + 1]!, dots.rgb[dot * 3 + 2]!];
      const when = one.time ? ` at ${one.time} seconds` : '';
      const { wanted } = one;
      let wrong: string | null = null;
      if (wanted.kind === 'above' && !(bright > wanted.than)) wrong = `At ${place(one.x, one.y)}${when} the picture should be ${wanted.than === LIT ? 'lit' : `brighter than ${wanted.than}`}, and it is ${shown(bright)}.`;
      if (wanted.kind === 'below' && !(bright < wanted.than)) wrong = `At ${place(one.x, one.y)}${when} the picture should be ${wanted.than === DARK ? 'dark' : `darker than ${wanted.than}`}, and it is ${shown(bright)}.`;
      if (wanted.kind === 'colour' && rgb.some((value, k) => !(Math.abs(value - wanted.rgb[k]!) <= wanted.within))) wrong = `At ${place(one.x, one.y)}${when} the colour should be about ${wanted.rgb.join(', ')}, and it is ${rgb.map(shown).join(', ')}.`;
      if (wanted.kind === 'brighter' || wanted.kind === 'darker') {
        const other = dots.bright[dotAt(dots.size, wanted.x, wanted.y)]!;
        const ahead = wanted.kind === 'brighter' ? bright - other : other - bright;
        if (!(ahead >= BY)) wrong = `At ${place(one.x, one.y)}${when} the picture should be ${wanted.kind} than at ${place(wanted.x, wanted.y)}, and it is ${shown(bright)} there against ${shown(other)}.`;
      }
      if (wrong) return { right: false, says: one.says ?? wrong, ...(one.says ? { markdown: true as const } : {}) };
    }
    return done !== undefined ? { right: true, says: done, markdown: true } : { right: true, says: 'Every place shows what it should.' };
  };
}
