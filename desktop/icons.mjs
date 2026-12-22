// icons.mjs: Moonforge's mark, Cells (docs/decisions/0020), put everywhere it is seen, from the two drawings the owner chose.
//
//   node desktop/icons.mjs           writes desktop/icon.svg, desktop/icon.png, desktop/icon.ico and the page's favicon (src/index.html)
//   node desktop/icons.mjs --look    writes nothing, and says whether each of them is what would be written
//
// The drawings are in docs/logo/ (written by docs/logo/make.mjs): the small one, on 16 units, for 16 to 64 px, where every edge falls on a pixel at 16, 32, 48
// and 64; and the large one, on 64 units, above that. A window's and a menu's icon is seen on a light ground or a dark one and cannot
// know which, so it stands on a tile of the app's night. A tab's icon can know, and is drawn for night and for day.
//
// Looked for first: a maker of icons in this repository, and there was none (the three files were kept as they were drawn once). The
// drawings are rectangles and nothing else, so they are read and painted here with what Node has, and no package.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const drawn = (name) => readFileSync(join(root, 'docs/logo', name), 'utf8');

/** The app's night ground (src/app.css), which the tile is. */
export const NIGHT = '#080d16';
/** The sizes of the icon a window and a menu take, and the one the picture beside them is. */
export const SIZES = [16, 24, 32, 48, 64, 256];
const SMALL_TO = 64;

/** A colour as red, green, blue and how much of it there is, each from 0 to 1. */
export function colour(said) {
  const hex = /^#([0-9a-f]{6})$/i.exec(said);
  if (hex) return [0, 2, 4].map((at) => parseInt(hex[1].slice(at, at + 2), 16) / 255).concat(1);
  const rgba = /^rgba\((\d+),(\d+),(\d+),([\d.]+)\)$/.exec(said.replaceAll(' ', ''));
  if (rgba) return [rgba[1] / 255, rgba[2] / 255, rgba[3] / 255, Number(rgba[4])];
  throw new Error(`icons.mjs: ${said} is no colour this reads. It reads #rrggbb and rgba(r,g,b,a).`);
}

/** The rectangles of a drawing, in the order they are painted, and the units it is drawn on. One that is only an outline is its
 *  stroke: the ring half a stroke to either side of its edge. */
export function rectsOf(svg) {
  const units = Number(/viewBox="0 0 (\d+) \1"/.exec(svg)?.[1]);
  if (!units) throw new Error('icons.mjs: the drawing has no square viewBox that begins at 0 0.');
  const rects = [...svg.matchAll(/<rect ([^>]*)\/>/g)].map(([, said]) => {
    const of = (name) => new RegExp(`(?:^| )${name}="([^"]*)"`).exec(said)?.[1];
    const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((name) => Number(of(name)));
    const round = Number(of('rx') ?? 0);
    if (of('fill') !== 'none') return { x, y, w, h, round, fill: of('fill') };
    const half = Number(of('stroke-width')) / 2;
    return { x: x - half, y: y - half, w: w + 2 * half, h: h + 2 * half, round: round + half, fill: of('stroke'), hole: { x: x + half, y: y + half, w: w - 2 * half, h: h - 2 * half, round: Math.max(0, round - half) } };
  });
  if (rects.length !== (svg.match(/<[a-z]+ /g)?.length ?? 0) - 1) throw new Error('icons.mjs: the drawing has more in it than rectangles, and only those are painted here.');
  return { units, rects };
}

const within = ({ x, y, w, h, round }, px, py) => {
  if (px < x || py < y || px > x + w || py > y + h) return false;
  const cx = Math.min(Math.max(px, x + round), x + w - round);
  const cy = Math.min(Math.max(py, y + round), y + h - round);
  return (px - cx) ** 2 + (py - cy) ** 2 <= round ** 2;
};

/** The tile with a drawing on it, as so many pixels a side: red, green, blue and alpha, a byte each. Each pixel is looked at in
 *  sixty-four places, so an edge that falls between two pixels is shared between them. */
export function painted(size, { units, rects }) {
  const tile = { x: 0, y: 0, w: units, h: units, round: units / 16, fill: NIGHT };
  const layers = [tile, ...rects].map((one) => ({ ...one, rgba: colour(one.fill) }));
  const pixels = Buffer.alloc(size * size * 4);
  const EACH = 8;
  for (let py = 0; py < size; py++)
    for (let px = 0; px < size; px++) {
      const sum = [0, 0, 0, 0];
      for (let sy = 0; sy < EACH; sy++)
        for (let sx = 0; sx < EACH; sx++) {
          const ux = ((px + (sx + 0.5) / EACH) * units) / size;
          const uy = ((py + (sy + 0.5) / EACH) * units) / size;
          // Colour times alpha, and alpha, one layer over the last.
          let [r, g, b, a] = [0, 0, 0, 0];
          for (const one of layers) {
            if (!within(one, ux, uy) || (one.hole && within(one.hole, ux, uy))) continue;
            const [lr, lg, lb, la] = one.rgba;
            [r, g, b, a] = [lr * la + r * (1 - la), lg * la + g * (1 - la), lb * la + b * (1 - la), la + a * (1 - la)];
          }
          sum[0] += r;
          sum[1] += g;
          sum[2] += b;
          sum[3] += a;
        }
      const at = (py * size + px) * 4;
      const alpha = sum[3] / (EACH * EACH);
      for (let c = 0; c < 3; c++) pixels[at + c] = alpha ? Math.round((sum[c] / (EACH * EACH) / alpha) * 255) : 0;
      pixels[at + 3] = Math.round(alpha * 255);
    }
  return pixels;
}

const chunk = (kind, data) => {
  const body = Buffer.concat([Buffer.from(kind, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body) >>> 0, body.length + 4);
  return out;
};

/** Pixels as a PNG: eight bits each of red, green, blue and alpha, no line of it filtered. */
export function png(size, pixels) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 6, 0, 0, 0], 8);
  const lines = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) pixels.copy(lines, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', head), chunk('IDAT', deflateSync(lines, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

/** The pixels of a PNG written as `png` writes one, and its size; null where it is not one. */
export function pixelsOf(file) {
  if (file.length < 33 || file.readUInt32BE(0) !== 0x89504e47 || file[24] !== 8 || file[25] !== 6) return null;
  const size = file.readUInt32BE(16);
  const data = [];
  for (let at = 8; at < file.length; at += 12 + file.readUInt32BE(at)) if (file.toString('latin1', at + 4, at + 8) === 'IDAT') data.push(file.subarray(at + 8, at + 8 + file.readUInt32BE(at)));
  const lines = inflateSync(Buffer.concat(data));
  if (lines.length !== size * (size * 4 + 1)) return null;
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    if (lines[y * (size * 4 + 1)] !== 0) return null;
    lines.copy(pixels, y * size * 4, y * (size * 4 + 1) + 1, (y + 1) * (size * 4 + 1));
  }
  return { size, pixels };
}

/** Several PNGs as one .ico, each said with its size. */
export function ico(all) {
  const head = Buffer.alloc(6 + 16 * all.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(all.length, 4);
  let from = head.length;
  all.forEach(({ size, file }, nth) => {
    const at = 6 + 16 * nth;
    head.set([size % 256, size % 256, 0, 0], at);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(file.length, at + 8);
    head.writeUInt32LE(from, at + 12);
    from += file.length;
  });
  return Buffer.concat([head, ...all.map(({ file }) => file)]);
}

/** The PNGs inside an .ico, each with its size. */
export function insideOf(file) {
  return Array.from({ length: file.readUInt16LE(4) }, (_, nth) => {
    const at = 6 + 16 * nth;
    return { size: file[at] || 256, file: file.subarray(file.readUInt32LE(at + 12), file.readUInt32LE(at + 12) + file.readUInt32LE(at + 8)) };
  });
}

const small = () => rectsOf(drawn('mark-small-dark.svg'));
const large = () => rectsOf(drawn('mark-dark.svg'));
/** The icon at a size: the small drawing up to 64 px, the large one above. */
export const iconAt = (size) => painted(size, size <= SMALL_TO ? small() : large());

/** The icon as a drawing: the tile, and the large drawing on it. */
export function iconSvg() {
  const inner = /<svg[^>]*>([\s\S]*)<\/svg>/.exec(drawn('mark-dark.svg'))[1];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="0" y="0" width="64" height="64" rx="4" fill="${NIGHT}"/>${inner}</svg>\n`;
}

/** A tab's icon: the small drawing with no tile, in the day's colours, and in the night's where the browser is dark. */
export function tabSvg() {
  const day = rectsOf(drawn('mark-small-light.svg')).rects;
  const night = rectsOf(drawn('mark-small-dark.svg')).rects;
  const kinds = [...new Set(day.map((one) => one.fill))];
  const nightOf = (fill) => night[day.findIndex((one) => one.fill === fill)].fill;
  const tight = (fill) => fill.replaceAll(' ', '');
  const style = `${kinds.map((fill, nth) => `.c${nth}{fill:${tight(fill)}}`).join('')}@media (prefers-color-scheme:dark){${kinds.map((fill, nth) => `.c${nth}{fill:${tight(nightOf(fill))}}`).join('')}}`;
  const same = day.length === night.length && day.every((one, nth) => ['x', 'y', 'w', 'h'].every((side) => one[side] === night[nth][side]) && nightOf(one.fill) === night[nth].fill);
  if (!same) throw new Error('icons.mjs: the small drawing is not the same cells by night and by day.');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><style>${style}</style>${day.map((one) => `<rect class="c${kinds.indexOf(one.fill)}" x="${one.x}" y="${one.y}" width="${one.w}" height="${one.h}"/>`).join('')}</svg>`;
}

/** The line of the page's head that gives a tab its icon. The drawing is in the line itself: the page is one file, and fetches nothing. */
export const tabLine = () => `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(tabSvg()).replaceAll("'", '%27')}" />`;

/** The page with that line in its head, after its title, in place of the one it had. */
export function pageWith(page) {
  const without = page.replace(/^[ \t]*<link rel="icon"[^\n]*\n/m, '');
  if (!/^([ \t]*)<title>[^\n]*\n/m.test(without)) throw new Error('icons.mjs: src/index.html has no line with its title, after which the icon goes.');
  return without.replace(/^([ \t]*)<title>[^\n]*\n/m, (title, indent) => `${title}${indent}${tabLine()}\n`);
}

/** Everything written, by where it goes. */
export function made() {
  const pictures = SIZES.map((size) => ({ size, file: png(size, iconAt(size)) }));
  return {
    'desktop/icon.svg': Buffer.from(iconSvg()),
    'desktop/icon.png': pictures.at(-1).file,
    'desktop/icon.ico': ico(pictures),
    'src/index.html': Buffer.from(pageWith(readFileSync(join(root, 'src/index.html'), 'utf8'))),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const look = process.argv.includes('--look');
  let stale = 0;
  for (const [name, file] of Object.entries(made())) {
    let was = null;
    try {
      was = readFileSync(join(root, name));
    } catch {
      /* not there yet */
    }
    const same = was !== null && was.equals(file);
    if (!same) stale += 1;
    if (!look) writeFileSync(join(root, name), file);
    console.log(`${name}: ${same ? 'as it was' : look ? 'is not what would be written' : 'written'}`);
  }
  if (look && stale) {
    console.error('icons.mjs: run `node desktop/icons.mjs` to write them from the drawings in docs/logo.');
    process.exit(1);
  }
}
