// The kit's sliders and choices in the light look, by the colours app.css gives them: how far each stands out from what is under it. How they
// look is seen in a page alone.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

type Colour = { rgb: number[]; alpha: number };

/** Every rule of the styles, its comments left out: what it is for, and what it says. */
const rules = [...readFileSync(new URL('./app.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, on, says]) => ({ on: on!.trim(), says: says!.trim() }));
const LIGHT = ':root[data-light] .mg-immediate';
const TRACKS = ['::-webkit-slider-runnable-track', '::-moz-range-track'].map((part) => `${LIGHT} .mg-slider input${part}`);
const KNOBS = ['::-webkit-slider-thumb', '::-moz-range-thumb'].map((part) => `${LIGHT} .mg-slider input${part}`);
const CHOICE = `${LIGHT} .mg-segments`;
const CHOSEN = `${LIGHT} .mg-segments-mark`;

/** The one ground a rule gives, where there is that one rule and it says nothing else. */
function groundOf(on: string): string {
  const found = rules.filter((one) => one.on === on);
  assert.equal(found.length, 1, `app.css has one rule ${on}`);
  const [, ground] = /^background: ([^;]+);$/.exec(found[0]!.says) ?? [];
  assert.ok(ground, `${on} gives a ground and nothing else`);
  return ground;
}

/** What the light look calls each of its colours. */
const named = new Map(rules.filter((one) => one.on === ':root:root:root[data-light]').flatMap((one) => [...one.says.matchAll(/(--[\w-]+): ([^;]+);/g)].map(([, name, value]) => [name!, value!] as const)));

function colour(words: string): Colour {
  const [, name] = /^var\((--[\w-]+)\)$/.exec(words) ?? [];
  if (name) {
    assert.ok(named.has(name), `the light look has ${name}`);
    return colour(named.get(name)!);
  }
  const [, hex] = /^#([\da-f]{6})$/i.exec(words) ?? [];
  if (hex) return { rgb: [0, 2, 4].map((at) => parseInt(hex.slice(at, at + 2), 16)), alpha: 1 };
  const [, parts] = /^rgba\(([^)]+)\)$/.exec(words) ?? [];
  if (parts) {
    const all = parts.split(',').map(Number);
    return { rgb: all.slice(0, 3), alpha: all[3]! };
  }
  const [, of, share] = /^color-mix\(in srgb, (.+) (\d+)%, transparent\)$/.exec(words) ?? [];
  assert.ok(of && share, `${words} is a colour this test can read`);
  const whole = colour(of);
  return { rgb: whole.rgb, alpha: (whole.alpha * Number(share)) / 100 };
}

const over = (top: Colour, under: number[]): number[] => top.rgb.map((one, at) => one * top.alpha + under[at]! * (1 - top.alpha));
const bright = (rgb: number[]): number => {
  const [r, g, b] = rgb.map((one) => one / 255).map((one) => (one <= 0.04045 ? one / 12.92 : ((one + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
/** How far two colours stand apart, from 1 to 21, as WCAG counts it. */
const apart = (one: number[], two: number[]): number => {
  const [low, high] = [bright(one), bright(two)].sort((a, b) => a - b);
  return (high! + 0.05) / (low! + 0.05);
};

/** The lightest and the darkest ground of the light look: its plain ones, and the page's own where its accent colours it most. */
function grounds(): number[][] {
  const page = rules.find((one) => one.on === 'html')?.says ?? '';
  const [, glow] = /(color-mix\(in srgb, var\(--mg-accent\) \d+%, transparent\))/.exec(page) ?? [];
  assert.ok(glow, 'the page has its glow');
  const plain = ['--mg-bg', '--mg-panel-solid', '--mg-raised-solid'].map((name) => colour(`var(${name})`).rgb);
  const all = [...plain, over(colour(glow), plain[0]!)].sort((a, b) => bright(a) - bright(b));
  return [all.at(-1)!, all[0]!];
}

/** The words of a choice that is not chosen are the kit's `--mg-dim`, on the ground its box is given. */
const wordsOn = (box: string, ground: number[]): number => apart(colour('var(--mg-dim)').rgb, over(colour(box), ground));
const lineOn = (line: string, ground: number[]): number => apart(over(colour(line), ground), ground);

test('in the light look the words of a choice that is not chosen stand out from their ground, 4.5 to 1 at least', (t) => {
  for (const ground of grounds()) {
    const found = wordsOn(groundOf(CHOICE), ground);
    t.diagnostic(`${found.toFixed(2)} to 1 on ${ground.map(Math.round)}`);
    assert.ok(found >= 4.5, `${found} on ${ground}`);
  }
});

test('in the light look the part of a slider’s line that is not filled stands out from the page, 2 to 1 at least, and the filled part is the accent', (t) => {
  for (const track of TRACKS) {
    const [, line] = /^linear-gradient\(90deg, var\(--mg-accent\) calc\(var\(--fill\) \* 100%\), (.+) 0\)$/.exec(groundOf(track)) ?? [];
    assert.ok(line, `${track} is filled with the accent as far as its knob, and goes on after it`);
    for (const ground of grounds()) {
      const found = lineOn(line, ground);
      t.diagnostic(`${found.toFixed(2)} to 1 on ${ground.map(Math.round)}`);
      assert.ok(found >= 2, `${track}: ${found} on ${ground}`);
    }
  }
});

test('in the light look the chosen word is told from the others by its ground, 1.5 to 1 at least, and by the line under it, 3 to 1, and is read on it', (t) => {
  for (const ground of grounds()) {
    const box = over(colour(groundOf(CHOICE)), ground);
    const chosen = over(colour(groundOf(CHOSEN)), box);
    const [told, line, word] = [apart(chosen, box), apart(colour('var(--mg-accent)').rgb, chosen), apart(colour('var(--mg-text)').rgb, chosen)];
    t.diagnostic(`${told.toFixed(2)}, ${line.toFixed(2)} and ${word.toFixed(2)} to 1 on ${ground.map(Math.round)}`);
    assert.ok(told >= 1.5 && line >= 3 && word >= 4.5, `${told}, ${line} and ${word} on ${ground}`);
  }
});

test('in the light look a slider’s knob stands out from the page, 3 to 1 at least, and each browser’s has a rule of its own', () => {
  for (const knob of KNOBS) for (const ground of grounds()) assert.ok(lineOn(groundOf(knob), ground) >= 3, `${knob} on ${ground}`);
  assert.deepEqual(rules.filter((one) => /\.mg-slider input::.*thumb/.test(one.on)).map((one) => one.on), KNOBS);
});

test('what the kit draws for a dark page is too faint on the light one, by the same arithmetic', () => {
  const [, darkest] = grounds();
  assert.ok(wordsOn('rgba(0, 0, 0, 0.3)', darkest!) < 4.5);
  for (const ground of grounds()) {
    assert.ok(lineOn('rgba(255, 255, 255, 0.1)', ground) < 2);
    assert.ok(lineOn('#ffffff', ground) < 3);
    assert.ok(apart(colour('var(--mg-raised-solid)').rgb, over(colour(groundOf(CHOICE)), ground)) < 1.5);
  }
});

test('the ground of a choice and the line of a slider are given for the light look alone, and each browser’s line in a rule of its own', () => {
  const lines = rules.filter((one) => /slider-runnable-track|range-track/.test(one.on));
  assert.deepEqual(lines.map((one) => one.on), TRACKS, 'one rule for each, with no other beside it');
  const boxes = rules.filter((one) => /\.mg-segments$/.test(one.on) && /background/.test(one.says));
  assert.deepEqual(boxes.map((one) => one.on), [CHOICE]);
});
