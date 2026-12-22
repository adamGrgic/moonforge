// node --test scripts/mark.test.mjs
// The mark, Cells (docs/decisions/0020), as it is put where it is seen by desktop/icons.mjs.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { colour, iconAt, insideOf, made, NIGHT, pixelsOf, rectsOf, SIZES, tabSvg } from '../desktop/icons.mjs';

const here = (name) => readFileSync(new URL(`../${name}`, import.meta.url));
const drawing = (name) => rectsOf(here(`docs/logo/${name}`).toString());
const byFill = ({ rects }) => Object.values(Object.groupBy(rects, (one) => one.fill)).map((all) => all.length).sort((a, b) => a - b);

test('the mark is twenty-five cells: twelve set and one lit make an M, and twelve are empty', () => {
  for (const name of ['mark-small-dark.svg', 'mark-small-light.svg', 'mark-dark.svg', 'mark-light.svg']) assert.deepEqual(byFill(drawing(name)), [1, 12, 12], name);
  const { rects } = drawing('mark-small-dark.svg');
  const lit = rects.filter((one) => one.fill === '#cfe2ff');
  assert.deepEqual(lit.map(({ x, y }) => [x, y]), [[7, 7]], 'the lit one is the middle of the grid');
});

test('the icon, its picture and its drawing are what the chosen drawings make now', () => {
  const now = made();
  assert.equal(here('desktop/icon.svg').toString(), now['desktop/icon.svg'].toString());
  assert.deepEqual(pixelsOf(here('desktop/icon.png')), pixelsOf(now['desktop/icon.png']));
  const kept = insideOf(here('desktop/icon.ico'));
  assert.deepEqual(kept.map((one) => one.size), SIZES, 'the sizes a window and a menu ask for');
  for (const [nth, one] of insideOf(now['desktop/icon.ico']).entries()) assert.deepEqual(pixelsOf(kept[nth].file), pixelsOf(one.file), `${one.size} px`);
});

test('at 16, 32, 48 and 64 px no edge of the icon falls between two pixels: each is the ground, a cell that is set, the lit one or an empty one', () => {
  const over = (said) => {
    const [r, g, b, a] = colour(said);
    const ground = colour(NIGHT);
    return [r, g, b].map((one, at) => Math.round((one * a + ground[at] * (1 - a)) * 255)).join(',');
  };
  const flat = new Set([NIGHT, '#eef3fa', '#cfe2ff', 'rgba(170,182,200,0.22)'].map(over));
  for (const size of [16, 32, 48, 64]) {
    const pixels = iconAt(size);
    const corner = size / 16;
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        // The tile's corners are round, by one pixel of sixteen.
        if ((x < corner || x >= size - corner) && (y < corner || y >= size - corner)) continue;
        const at = (y * size + x) * 4;
        assert.equal(pixels[at + 3], 255, `${size} px: the pixel at ${x}, ${y} is whole`);
        assert.ok(flat.has(pixels.subarray(at, at + 3).join(',')), `${size} px: the pixel at ${x}, ${y} is ${pixels.subarray(at, at + 3).join(',')}, which is a mixture`);
      }
  }
});

test('a tab’s icon is in the page itself, drawn for day, and for night where the browser is dark', () => {
  const page = here('src/index.html').toString();
  assert.equal(page, made()['src/index.html'].toString(), 'the page’s line is what icons.mjs writes');
  const line = /<link rel="icon" type="image\/svg\+xml" href="data:image\/svg\+xml,([^"]+)" \/>/.exec(page);
  assert.ok(line, 'the page has the line');
  const drawn = decodeURIComponent(line[1]);
  assert.equal(drawn, tabSvg());
  assert.match(drawn, /^<svg [^>]*viewBox="0 0 16 16"/);
  const [day, night] = drawn.split('@media (prefers-color-scheme:dark)');
  assert.match(day, /#101a28/);
  assert.match(night, /#eef3fa/);
  assert.equal(drawn.match(/<rect /g).length, 25);
  assert.doesNotMatch(page, /href="(?!data:|\.\/)[^"]*"/, 'nothing in the head is fetched from elsewhere');
});
