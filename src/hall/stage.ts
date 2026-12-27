// The hall as moonglass's Simulation template mounts it (docs/factory.md, part 5): the floor, drawn once, and over it the marks that move,
// drawn once for each step. It asks for no frame itself: the template draws it where the step, the size or the look is another. Where all
// of it stands, and what it says, is draw.ts's; here it only becomes elements. The look's colours are the stylesheet's (hall.css).

import type { SimMounted, SimStage } from '../../../moonglass/src/core/simstage.ts';
import type { Drawn, Moving } from './draw.ts';
import { floorOf, glides, MARK_PATHS, movingOf, SIGN_PATHS, typeAt } from './draw.ts';
import type { Hall } from './lay.ts';
import type { Shift } from './model.ts';
import { shiftSaid } from './says.ts';
import type { Made } from './shift.ts';
import { PER_SECOND } from './shift.ts';
import type { HallNow } from './stand.ts';

const SVG = 'http://www.w3.org/2000/svg';
function made({ tag, at, text }: Drawn | { tag: 'svg' | 'g'; at: Drawn['at']; text?: string }): SVGElement {
  const one = document.createElementNS(SVG, tag);
  for (const [name, value] of Object.entries(at)) one.setAttribute(name, String(value));
  if (text !== undefined) one.textContent = text;
  return one;
}

/** Whether the page is not to move: animations are off, the flat tier is worn, or the computer asks for reduced motion. */
export const calmNow = (): boolean => {
  const { motion, tier } = document.documentElement.dataset;
  return motion === 'calm' || tier === 'flat' || matchMedia('(prefers-reduced-motion: reduce)').matches;
};

export interface StageOf {
  hall: Hall;
  now: HallNow;
  /** What the shift on show is made of. */
  made: Pick<Made, 'lit' | 'results'>;
  /** A tile, in pixels. */
  tile: number;
  /** The step Continue goes to. */
  marked: string | null;
  /** The speed it is played at: a mark glides for less than a step takes. */
  speed: () => number;
}

export function hallStage({ hall, now, made: of, tile, marked, speed }: StageOf): SimStage<Shift> {
  const looksOf = ({ mark, tint, misread, tick }: Moving) => [mark, tint, misread, tick].join();
  return {
    kind: 'mounted',
    says: (state) => shiftSaid(now, of, state),
    mount(into): SimMounted<Shift> {
      const [width, height] = [hall.wide * tile, hall.high * tile];
      const svg = made({ tag: 'svg', at: { class: 'hall-drawn', width, height, viewBox: `0 0 ${width} ${height}`, 'font-size': typeAt(tile),'aria-hidden': 'true' } });
      const layer = made({ tag: 'g', at: { class: 'hall-marks' } });
      const more = made({ tag: 'text', at: { class: 'hall-note is-faint', x: (hall.desk.x + 10.5) * tile, y: Math.round((hall.desk.y + 0.8) * tile) } });
      svg.append(...floorOf(hall, now, tile, marked).map(made), more, layer);
      into.append(svg);

      const there = new Map<number, { one: SVGElement; looks: string }>();
      let drawnAt: number | null = null;
      const draw = (state: Shift, step: number): void => {
        const gliding = glides(drawnAt, step, calmNow());
        drawnAt = step;
        layer.style.setProperty('--hall-glide', gliding ? `${Math.round(Math.min(220, 800 / (PER_SECOND * speed())))}ms` : '0ms');
        const { all, more: beyond } = movingOf(hall, now, of, state);
        const stay = new Set(all.map((one) => one.key));
        for (const [key, { one }] of there) if (!stay.has(key)) (one.remove(), there.delete(key));
        for (const each of all) {
          const looks = looksOf(each);
          const had = there.get(each.key);
          const one = had?.one ?? made({ tag: 'g', at: { class: 'hall-moving' } });
          if (had?.looks !== looks) {
            one.replaceChildren(
              made({ tag: 'path', at: { class: 'hall-mark', d: MARK_PATHS[each.mark], ...(each.tint ? { 'data-tint': each.tint } : {}) } }),
              ...(each.misread ? [made({ tag: 'path', at: { class: 'hall-tick', 'data-sign': each.misread, d: SIGN_PATHS[each.misread], transform: 'translate(0 9)' } })] : []),
              ...(each.tick ? [made({ tag: 'path', at: { class: 'hall-tick', 'data-sign': each.tick, d: SIGN_PATHS[each.tick], transform: 'translate(0 -9)' } })] : []),
            );
            there.set(each.key, { one, looks });
          }
          one.style.transform = `translate(${Math.round(each.x * tile)}px, ${Math.round(each.y * tile)}px)`;
          if (!had) layer.append(one);
        }
        more.textContent = beyond ? `and ${beyond} more` : '';
      };
      // Its size is the tile's, which whoever mounts it chooses: another tile is another stage.
      return { draw, resize: () => {}, dispose: () => svg.remove() };
    },
  };
}
