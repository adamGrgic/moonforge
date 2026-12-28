// The words in the courses' figures fit where they stand: none past the picture's edge, and none over other words.
// A figure's words are drawn in the sans-serif of whoever looks, and one system's is far wider than another's. So they are measured here
// for a wide one, DejaVu Sans, by the table below: what fits in it fits in the narrower ones. It is an estimate, and nothing is drawn.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const COURSES = fileURLToPath(new URL('../courses/', import.meta.url));

// How far each letter goes, in thousandths of the letters' size: the letters of one width stand together.
const table = (rows) => new Map(Object.entries(rows).flatMap(([width, letters]) => [...letters].map((one) => [one, Number(width)])));
const PLAIN = table({
  275: "'", 278: 'ijl', 295: 'IJ', 318: ' .,·’‘', 337: ':;/\\|', 352: 'f', 361: '-', 390: '()[]', 392: 't', 401: '!²³', 411: 'r', 460: '"', 500: '*_–°',
  518: '“”', 521: 's', 525: 'z', 531: '?', 550: 'c', 557: 'L', 575: 'F', 579: 'k', 592: 'vxy', 603: 'P', 611: 'TY', 612: 'oθ', 613: 'a', 615: 'e', 632: 'E',
  634: 'hnuµ', 635: 'bdgpqS', 636: '0123456789${}€', 656: 'K', 684: 'AV', 685: 'XZ', 686: 'B', 695: 'R', 698: 'C', 732: 'U', 748: 'N', 752: 'H', 770: 'D',
  775: 'G', 780: '&', 787: 'OQ', 818: 'w', 838: '=+×÷−<>→←↑↓≈≤≥≠~^#', 863: 'M', 950: '%', 974: 'm', 989: 'W',
});
const BOLD = table({
  306: "'", 343: 'ijl', 348: ' ', 365: '/\\|', 372: 'IJ', 380: '.,·’‘', 400: ':;', 415: '-', 435: 'f', 456: '!', 457: '()[]', 478: 't', 493: 'r', 500: '_–°',
  521: '"', 523: '*', 580: '?', 582: 'z', 593: 'c', 595: 's', 637: 'L', 645: 'x', 652: 'vy', 665: 'k', 675: 'a', 678: 'e', 682: 'T', 683: 'EF', 687: 'o',
  696: '0123456789$€', 712: 'hnu', 716: 'bdgpq', 720: 'S', 724: 'Y', 725: 'Z', 733: 'P', 734: 'C', 762: 'B', 770: 'R', 771: 'X', 774: 'AV', 775: 'K',
  812: 'U', 821: 'G', 830: 'D', 837: 'HN', 838: '=+×÷−<>→←≈≤≥≠~^#', 850: 'OQ', 872: '&', 924: 'w', 995: 'M', 1002: '%', 1042: 'm', 1103: 'W',
});
const MONO = 602; // each letter of the fixed-width one
const UNKNOWN = 1000; // a letter in neither table is taken to be as wide as it is high, which few are
// How far letters reach above the line they stand on, and below it: "a" is lower than "b", and "g" goes deeper.
const high = (words) => (/^[acegmnopqrsuvwxyz .,:;·_+=~×÷→←≈<>−–-]*$/.test(words.normalize('NFD')) ? 0.56 : 0.76);
const deep = (words) => (/[gjpqyQ,;()[\]{}|_$µ]/.test(words) ? 0.21 : 0.02);
const SLACK = 1; // the table is an estimate: a run of less than this is no fault

const attr = (said, name) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(said)?.[1];
const plain = (said) => said.replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code))).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

/** How far words go, in the units of the drawing. An accent takes no room of its own. */
function wide(words, size, { bold = false, mono = false } = {}) {
  const widths = bold ? BOLD : PLAIN;
  return [...words.normalize('NFD').replace(/\p{M}/gu, '')].reduce((sum, one) => sum + (mono ? MONO : (widths.get(one) ?? UNKNOWN)), 0) * size / 1000;
}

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
