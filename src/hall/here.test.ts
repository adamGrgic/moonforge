// What is drawn cannot be loaded here, so what its files say is read: that the hall is nowhere until there is one, that its keys act only
// within it, and that nothing of it runs on by itself.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import { hallKey } from './keys.ts';
import { hallModel, SHIFT } from './model.ts';
import { HallPlayer, PER_SECOND, SPEEDS } from './shift.ts';
import { CAR, ROLES } from './small.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
/** The hall's own files, without their comments: words are free to speak of what the code may not do. */
const FILES = readdirSync(new URL('.', import.meta.url)).filter((one) => /\.tsx?$/.test(one) && !/\.test\.ts$|^(small|largest)\.ts$/.test(one));
const code = (path: string) => read(path).replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '');

test('with no factory here there is no hall: main makes no panel of it, and a lesson’s page has neither of its lines', () => {
  const main = code('../main.tsx');
  assert.match(main, /const brought: [^=]+= \{ factory: null, roles: null \}/, 'nothing brings a factory yet');
  assert.match(main, /const panels = panelsWith\(info\.panels, brought\)/);
  assert.match(main, /if \(hall\) panel\('hall', hall\.Panel\)/);
  assert.doesNotMatch(main.replace('panelsWith(info.panels, brought)', ''), /info\.panels/, 'every list of the panels is the one with the hall in it, or without');
  assert.match(code('./here.tsx'), /if \(!bench\.factory \|\| !bench\.roles\) return null;/);
  const notebook = code('../notebookview.tsx');
  assert.match(notebook, /\{focus && hall && lesson && <hall\.Under /);
  assert.match(notebook, /right=\{hall \? <hall\.After file=\{step\.file\} \/> : undefined\}/);
  assert.match(code('../pageview.tsx'), /\{answer\?\.right && right\}\s*\{next && \(/, 'what is in place stands under a right answer, before the way on');
});

test('the template is put together by its parts, so the app keeps its title, its look and its keys', () => {
  for (const file of FILES) {
    assert.doesNotMatch(code(file), /mountTemplate|document\.title|commands\.add|\bbind\(|prefix="sim"/, file);
    assert.doesNotMatch(code(file), /addEventListener\('key/, `${file} hears no key outside the hall`);
  }
  assert.match(code('./panel.tsx'), /onKeyDown=\{\(event\) => \{\s*if \(!player \|\| !hallKey\(/);
});

test('nothing of the hall runs on by itself: it sets no timer, asks for nothing over the network, and has one player', () => {
  const all = FILES.map((file) => [file, code(file)] as const);
  for (const [file, text] of all) assert.doesNotMatch(text, /setInterval|setTimeout|\bfetch\(|keepGoing|\bonFrame|EventSource|WebSocket/, file);
  // The one frame asked for is for the keyboard, once a press opened the hall.
  assert.deepEqual(all.filter(([, text]) => /requestAnimationFrame/.test(text)).map(([file]) => file), ['here.tsx']);
  assert.equal(all.reduce((n, [, text]) => n + (text.match(/new HallPlayer\(/g)?.length ?? 0), 0), 1);
});

test('a machine is a button with a name, an area not in this version among them, and the drawing says its minute in words', () => {
  const panel = code('./panel.tsx');
  assert.match(panel, /hall\.areas\.map\(\(\{ id, machine \}\) => \(\s*<button/);
  assert.match(panel, /aria-label=\{machineLabel\(now, id\)\}/);
  assert.match(panel, /<StageDrawn [^>]*label=\{shiftSaid\(/);
});

test('a key is let be where it is written, presses what has the keyboard, or is held with another', () => {
  const app = { frames: { keepGoing: () => () => {}, invalidate: () => {} } } as unknown as MoonGlass;
  const model = hallModel(CAR, ROLES, [], {});
  const player = new HallPlayer(app, model, { 'orders an hour': 60, 'fault rate': 0.1, product: 'Estate' }, 1, SHIFT, PER_SECOND, SPEEDS);
  /** Something that has the keyboard, by the selectors it fits. */
  const on = (...fits: string[]) => ({ closest: (selector: string) => fits.some((one) => selector.split(', ').includes(one)) || null });
  assert.equal(hallKey({ key: '.', target: on() }, player), true);
  assert.equal(player.at(), 1);
  for (const held of [on('textarea'), on('input'), on('[role="slider"]'), on('[role="tablist"]')]) assert.equal(hallKey({ key: '.', target: held }, player), false);
  assert.equal(hallKey({ key: ' ', target: on('button') }, player), false, 'Space presses the button');
  assert.equal(hallKey({ key: '.', target: on('button') }, player), true, 'a button takes no other key');
  for (const held of [{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { defaultPrevented: true }, { isComposing: true }]) assert.equal(hallKey({ key: '.', target: on(), ...held }, player), false);
  assert.equal(hallKey({ key: 'constructor', target: on() }, player), false);
  assert.equal(player.at(), 2);
});
