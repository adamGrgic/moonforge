import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Card, Reading } from './graphics.ts';
import { adapterSaid, cardFigures, cardLines, cardsMissing, compilerSaid, memorySaid } from './graphics.ts';

const card: Card = { name: 'NVIDIA GeForce RTX 4070 Ti', memory_mib: 12282, used_mib: 1534, busy: 7, driver: '610.88' };
const reading = (driver: Reading['driver'], cards: Card[] = []): Reading => ({ driver, cards, compilers: [{ language: 'CUDA', found: false }] });

test('a card read is shown with its memory, what of it is in use, how busy it is and its driver', () => {
  assert.equal(cardsMissing(reading('read', [card])), null);
  assert.deepEqual(cardFigures(card), [
    { label: 'Busy', value: '7', unit: '%' },
    { label: 'Memory in use', value: '1.5 GB', sentence: 'of 12.0 GB' },
  ]);
  assert.deepEqual(cardLines(card), [['Memory', '12.0 GB'], ['Driver', '610.88']]);
  assert.deepEqual([memorySaid(512), memorySaid(1024), memorySaid(24564)], ['512 MB', '1.0 GB', '24.0 GB']);
});

test('of two cards each is shown, and a line its card did not say is left out rather than guessed', () => {
  const other: Card = { name: 'NVIDIA RTX A2000', memory_mib: 6138, used_mib: null, busy: null, driver: '610.88' };
  assert.equal(cardsMissing(reading('read', [card, other])), null);
  assert.deepEqual(cardFigures(other), []);
  assert.deepEqual(cardLines(other), [['Memory', '6.0 GB'], ['Driver', '610.88']]);
});

test('where no card was read the panel says why in one plain line, and names no card', () => {
  const said = (['none', 'failed', 'garbled', 'slow'] as const).map((driver) => cardsMissing(reading(driver))!);
  assert.deepEqual(said, [
    'No graphics driver is found on this machine that says which card it has.',
    'The graphics driver is here, but it could not say which card there is.',
    'The graphics driver answered in a way this cannot read, so no card is named.',
    'The graphics driver took too long to answer. It is asked again in a few seconds.',
  ]);
  assert.ok(cardsMissing(reading('read', [])));
  for (const one of said) assert.doesNotMatch(one, /NVIDIA|GeForce|RTX|AMD|Intel|nvidia-smi/);
});

test('the adapter the page draws with is said as far as the browser says it, and why where there is none', () => {
  assert.deepEqual(adapterSaid({ vendor: 'nvidia', architecture: 'ada-lovelace', device: '', description: '' }), {
    line: 'WebGPU is available.',
    lines: [['Vendor', 'nvidia'], ['Architecture', 'ada-lovelace']],
  });
  assert.equal(adapterSaid({}).line, 'WebGPU is available, and the browser says nothing of its adapter.');
  assert.equal(adapterSaid({ vendor: 'google', fallback: true }).line, 'WebGPU is available. Its adapter is a software one, on the processor.');
  assert.match(adapterSaid({ miss: { kind: 'no-api' } }).line, /^WebGPU is not available: this browser offers no WebGPU .*WebGL2 or the 2D canvas instead\.$/);
  assert.match(adapterSaid({ miss: { kind: 'no-adapter' } }).line, /^WebGPU is not available: WebGPU offered no adapter/);
  assert.equal(adapterSaid(null).line, 'Asking the browser for WebGPU…');
});

test('what a lesson for the card runs on is said by whether its compiler is found', () => {
  assert.equal(compilerSaid({ language: 'CUDA', found: false }), 'No CUDA compiler: CUDA lessons run on what stands in for the graphics card.');
  assert.equal(compilerSaid({ language: 'CUDA', found: true }), 'A CUDA compiler is found: CUDA lessons can run on the graphics card.');
});

test('the page names no company and no tool of the card: the server says which card and which language', () => {
  for (const file of ['./graphics.ts', './graphicsview.tsx']) assert.doesNotMatch(readFileSync(new URL(file, import.meta.url), 'utf8'), /nvidia|cuda|nvcc|geforce/i, file);
});
