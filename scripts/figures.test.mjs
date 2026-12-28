// The words in the courses' figures fit where they stand: none past the picture's edge, and none over other words.
// How far words go is an estimate for a wide letter, by the table in scripts/widths.mjs, and nothing is drawn.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { deep, high, SLACK, wide } from './widths.mjs';

const COURSES = fileURLToPath(new URL('../courses/', import.meta.url));

const attr = (said, name) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(said)?.[1];
const plain = (said) => said.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** Every run of words in a drawing: what it says, its four corners, the way it goes, and what keeps it from being measured. */
function wordsOf(svg) {
  const open = [];
  const words = [];
  for (const tag of svg.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(\/?)(svg|g|text)\b([^>]*?)(\/?)>([^<]*)/g)) {
    const [, closes, name, own, empty, inside] = tag;
    if (closes) open.pop();
    if (closes || empty) continue;
    open.push(own);
    if (name !== 'text') continue;
    const got = (what) => open.map((one) => attr(one, what)).findLast((one) => one !== undefined);
    const said = plain(inside);
    const turn = /^rotate\((-?[\d.]+)[ ,]+(-?[\d.]+)[ ,]+(-?[\d.]+)\)$/.exec(attr(own, 'transform') ?? '');
    const moved = open.filter((one) => attr(one, 'transform') !== undefined).length;
    const whole = tag.input.startsWith('</text>', tag.index + tag[0].length);
    if (!whole || moved > (turn ? 1 : 0)) {
      words.push({ said, cannot: whole ? 'is moved by a transform that is no turn of its own: give its place in x and y' : 'has a tag among its words: give each line a <text> of its own' });
      continue;
    }
    const size = parseFloat(got('font-size') ?? '16');
    const long = wide(said, size, { bold: /^(bold|[6-9]00)$/.test(got('font-weight') ?? ''), mono: /mono/.test(got('font-family') ?? '') });
    const anchor = got('text-anchor') ?? 'start';
    const x = Number(attr(own, 'x') ?? 0) - (anchor === 'middle' ? long / 2 : anchor === 'end' ? long : 0);
    const y = Number(attr(own, 'y') ?? 0);
    const [angle, cx, cy] = turn ? turn.slice(1).map(Number) : [0, 0, 0];
    const [cos, sin] = [Math.cos(angle * Math.PI / 180), Math.sin(angle * Math.PI / 180)];
    const [up, down] = [y - high(said) * size, y + deep(said) * size];
    const corners = [[x, up], [x + long, up], [x + long, down], [x, down]]
      .map(([px, py]) => [cx + (px - cx) * cos - (py - cy) * sin, cy + (px - cx) * sin + (py - cy) * cos]);
    words.push({ said, corners, along: [cos, sin] });
  }
  return words;
}

/** How far two runs of words lie over each other along a line: below 0 where there is room between them. */
function shared(one, two, [dx, dy]) {
  const [a, b] = [one, two].map(({ corners }) => corners.map(([x, y]) => x * dx + y * dy));
  return Math.min(Math.max(...a), Math.max(...b)) - Math.max(Math.min(...a), Math.min(...b));
}

/** What is wrong with a drawing's words, each a sentence. */
function wordsThatRunOver(svg) {
  const [left, top, width, height] = attr(/<svg\b([^>]*)>/.exec(svg)[1], 'viewBox').split(/[\s,]+/).map(Number);
  const wrong = [];
  const words = wordsOf(svg);
  for (const { said, cannot } of words) if (cannot) wrong.push(`"${said}" ${cannot}`);
  const placed = words.filter((one) => !one.cannot && one.said);
  for (const [at, one] of placed.entries()) {
    const xs = one.corners.map(([x]) => x);
    const ys = one.corners.map(([, y]) => y);
    const past = { left: left - Math.min(...xs), right: Math.max(...xs) - left - width, top: top - Math.min(...ys), bottom: Math.max(...ys) - top - height };
    for (const [edge, by] of Object.entries(past)) if (by > SLACK) wrong.push(`"${one.said}" runs ${Math.round(by)} past the ${edge} edge`);
    for (const two of placed.slice(at + 1)) {
      // Two boxes are apart where there is room between them along one of their own sides.
      const sides = [one, two].flatMap(({ along: [dx, dy] }) => [[dx, dy], [-dy, dx]]);
      if (sides.every((side) => shared(one, two, side) > SLACK)) wrong.push(`"${one.said}" runs ${Math.round(shared(one, two, one.along))} into "${two.said}"`);
    }
  }
  return wrong;
}

const drawings = readdirSync(COURSES, { recursive: true }).map((one) => one.replaceAll('\\', '/')).filter((one) => one.endsWith('.svg')).sort();

test('the words of every drawing in the courses fit in it, in wide letters too: none runs past its edge or into other words', () => {
  assert.ok(drawings.length > 0, 'no drawing was found in courses/');
  const wrong = drawings.flatMap((file) => wordsThatRunOver(readFileSync(COURSES + file, 'utf8')).map((one) => `courses/${file}: ${one}`));
  assert.equal(wrong.length, 0, `${wrong.length} to set anew, in ${new Set(wrong.map((one) => one.split(': ')[0])).size} of ${drawings.length} drawings. Put the words on two lines, make the drawing higher, or move them:\n${wrong.join('\n')}`);
});

test('words that run past an edge or into others are named, turned ones too, and words with room are not', () => {
  const drawn = (inside) => wordsThatRunOver(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60" font-size="10">${inside}</svg>`);
  assert.deepEqual(drawn('<text x="10" y="20">mmmm</text><text x="60" y="20">mm</text><text x="10" y="32">mmmm</text>'), []);
  assert.deepEqual(drawn('<text x="70" y="20">mmmm</text>'), ['"mmmm" runs 9 past the right edge']);
  assert.deepEqual(drawn('<g text-anchor="middle"><text x="10" y="20">mmmm</text></g>'), ['"mmmm" runs 9 past the left edge']);
  assert.deepEqual(drawn('<text x="10" y="62">mm</text>'), ['"mm" runs 2 past the bottom edge']);
  assert.deepEqual(drawn('<text x="10" y="20">mmmm</text><text x="40" y="22">mm</text>'), ['"mmmm" runs 9 into "mm"']);
  assert.deepEqual(drawn('<text x="50" y="30" text-anchor="middle" transform="rotate(-90 50 30)">mmmm</text>'), [], 'turned on its side, it fits');
  assert.deepEqual(drawn('<text x="50" y="30" text-anchor="middle" transform="rotate(-90 50 30)">mmmmmmmm</text>'), ['"mmmmmmmm" runs 9 past the top edge', '"mmmmmmmm" runs 9 past the bottom edge']);
  assert.deepEqual(drawn('<text x="50" y="30" text-anchor="middle" transform="rotate(-90 50 30)">mmmm</text><text x="45" y="30">mm</text>').length, 1, 'and other words lie over it');
  assert.deepEqual(drawn('<text x="10" y="20" font-weight="bold">mmmmmmmmm</text><text x="10" y="40">mmmmmmmmm</text>'), ['"mmmmmmmmm" runs 4 past the right edge'], 'bold letters are wider');
});

test('words this cannot measure are named, and never passed over', () => {
  const drawn = (inside) => wordsThatRunOver(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60">${inside}</svg>`);
  assert.match(drawn('<g transform="translate(90 0)"><text x="0" y="20">moved</text></g>').join(), /"moved" is moved by a transform/);
  assert.match(drawn('<text x="0" y="20">one <tspan x="0" dy="12">two</tspan></text>').join(), /"one" has a tag among its words/);
});
