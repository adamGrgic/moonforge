// Moonforge's mark, Cells: an M set in memory, twenty-five cells, thirteen of them set, and the one that just ran lit, as
// Moonforge shows what ran step by step. Drawn by hand as SVG, twice, as icons are: a small drawing on a 16-unit grid for
// 16 and 32 px, where every edge falls on a pixel, and a large one on a 64-unit grid for 128 px and up. The colours are
// the app's own (src/app.css): the night's ground, text and moonlight, and the day's.
//
//   node docs/logo/make.mjs      writes the mark and the lockup under docs/logo/, night and day


import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** The app's two grounds and what is drawn on each (src/app.css, and moonglass's day look under it). */
const GROUNDS = {
  dark: {
    name: 'Night',
    ground: '#080d16',
    tile: '#101722',
    rim: 'rgba(170,182,200,0.36)',
    ink: '#eef3fa',
    glow: '#cfe2ff',
    haze: '#cfe2ff',
    dim: '#7d8a9e',
    faint: 'rgba(170,182,200,0.22)',
  },
  light: {
    name: 'Day',
    ground: '#e9eff5',
    tile: '#f7fafc',
    rim: 'rgba(20,40,70,0.24)',
    ink: '#101a28',
    glow: '#1f4e86',
    haze: '#8fb0d8',
    dim: '#7a879a',
    faint: 'rgba(20,40,70,0.13)',
  },
};

// ---------------------------------------------------------------------------------------------------------------------
// The word, drawn: a thin geometric "Moonforge" on a 40-unit cap height (x-height 26, the g's tail below), square ends,
// no font needed. The M's diagonals start inside its stems, so its shoulders stay square and never come to a point.

const WORD = [
  'M1.5 40V0M30.5 0V40M1.5 2.2L16 30L30.5 2.2', // M
  'M110.5 40V14M110.5 24A9.5 9.5 0 0 1 129.5 24V40', // n
  'M140.5 40V11A9.5 9.5 0 0 1 150 1.5H153M134 14.5H149', // f
  'M190.5 40V14M190.5 27A11.5 11.5 0 0 1 202 15.5H205', // r
  'M234.5 14V44A10 10 0 0 1 224.5 54H211', // g, its stem and tail
  'M245 27H270A12.5 12.5 0 1 0 266.3 35.8', // e
].join('');
const ROUND = [53, 88, 168, 222]; // the three o and the g's bowl, each a circle on the x-height
const WORD_WIDTH = 272;

const word = (p, x, y, scale) =>
  `<g transform="translate(${x} ${y}) scale(${scale})" fill="none" stroke="${p.ink}" stroke-width="3" stroke-linejoin="miter">` +
  `<path d="${WORD}"/>${ROUND.map((cx) => `<circle cx="${cx}" cy="27" r="12.5"/>`).join('')}</g>`;

// ---------------------------------------------------------------------------------------------------------------------
// The mark: `large(p)` on 64 units and `small(p)` on 16.

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`;

// The pixel M of Cells, on five columns and five rows: both stems, and the V between them.
const CELLS = new Set(['0,0', '0,1', '0,2', '0,3', '0,4', '4,0', '4,1', '4,2', '4,3', '4,4', '1,1', '3,1', '2,2']);

const MARK = {
    slug: 'cells',
    name: 'Cells',
    ink: [3, 59],
    line: 'An M set in memory: twenty-five cells, thirteen of them set, and the one that just ran lit, as Moonforge shows what ran step by step.',
    at16: 'Reads: cells of 2 px on a 1 px grid make an exact pixel M. Good at 16 px, though any pixel letter is a common idea, and a lit grid leans towards a circuit board.',
    large: (p) => {
      let out = '';
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 5; c++) {
          const x = 3 + c * 12;
          const y = 3 + r * 12;
          if (c === 2 && r === 2) out += `<rect x="${x}" y="${y}" width="8" height="8" rx="0.25" fill="${p.glow}"/>`;
          else if (CELLS.has(`${c},${r}`)) out += `<rect x="${x}" y="${y}" width="8" height="8" rx="0.25" fill="${p.ink}"/>`;
          else out += `<rect x="${x + 0.25}" y="${y + 0.25}" width="7.5" height="7.5" rx="0.25" fill="none" stroke="${p.faint}" stroke-width="0.5"/>`;
        }
      return out;
    },
    small: (p) => {
      let out = '';
      for (let r = 0; r < 5; r++)
        for (let c = 0; c < 5; c++) {
          const fill = c === 2 && r === 2 ? p.glow : CELLS.has(`${c},${r}`) ? p.ink : p.faint;
          out += rect(1 + c * 3, 1 + r * 3, 2, 2, fill);
        }
      return out;
    },
  };

// ---------------------------------------------------------------------------------------------------------------------
// Writing it out.

const svg = (box, inner, size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box[0]} ${box[1]}"${size ? ` width="${size[0]}" height="${size[1]}"` : ''}>${inner}</svg>`;

// The mark and the word: the word's cap height half the mark's, set a fixed gap after the mark's own ink.
const GAP = 13;
const SCALE = 0.62;
const box = (d) => [d.ink[0] - 2, d.ink[1] - d.ink[0] + GAP + WORD_WIDTH * SCALE + 4];
const lockup = (d, p, id) => d.large(p, id) + word(p, d.ink[1] + GAP, 32 - 20 * SCALE, SCALE);
const lockupSvg = (d, p, id, k) => {
  const [x, w] = box(d);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} 0 ${w} 64" width="${w * k}" height="${64 * k}">${lockup(d, p, id)}</svg>`;
};


mkdirSync(here, { recursive: true });
for (const [g, p] of Object.entries(GROUNDS)) {
  writeFileSync(join(here, `mark-${g}.svg`), svg([64, 64], MARK.large(p), [512, 512]) + '\n');
  writeFileSync(join(here, `mark-small-${g}.svg`), svg([16, 16], MARK.small(p), [16, 16]) + '\n');
  writeFileSync(join(here, `lockup-${g}.svg`), lockupSvg(MARK, p, 'a', 4) + '\n');
}
