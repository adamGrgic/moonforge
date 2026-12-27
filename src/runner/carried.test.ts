import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Fetches } from './carried.ts';
import { carried } from './carried.ts';

const bytes = (text: string) => new TextEncoder().encode(text);
/** What stands beside the page, by its address, and every address that was asked for. */
function beside(files: Record<string, string>) {
  const asked: string[] = [];
  const get: Fetches = (at) => {
    asked.push(at);
    const text = files[at];
    if (text === undefined) return Promise.resolve({ ok: false, json: () => Promise.reject(new Error('none')), arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) });
    return Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(text)), arrayBuffer: () => Promise.resolve(bytes(text).buffer) });
  };
  return { files, asked, get };
}
const ONE = { name: 'Runs it', version: '1', language: 'Python 9.1', endings: ['py'], folder: 'runners/one', starts: 'begins.mjs', files: [{ name: 'core.wasm', size: 4 }], licence: 'Ours.', source: 'https://example.com' };
const listed = (...runners: unknown[]) => JSON.stringify({ runners });
const there = (...runners: unknown[]) => beside({ './runners.json': listed(...runners), './runners/one/begins.mjs': 'begins', './runners/one/core.wasm': 'core' });

test('a language the build brought a runner for is there by its id, and nothing of it is fetched before it is wanted', async () => {
  const { asked, get } = there(ONE);
  const all = await carried(get);
  assert.deepEqual([Object.keys(all), all['python']!.by, asked], [['python'], 'Python 9.1', ['./runners.json']]);
  const begins = await all['python']!.begins!();
  assert.deepEqual(begins, { starts: 'begins.mjs', files: { 'begins.mjs': bytes('begins'), 'core.wasm': bytes('core') } });
  assert.deepEqual(asked.slice(1).sort(), ['./runners/one/begins.mjs', './runners/one/core.wasm']);
  assert.equal(await all['python']!.begins!(), begins, 'a frame opened later is given the same, and nothing is fetched again');
  assert.equal(asked.length, 3);
});

test('a build with no runner, no list, or one that cannot be read has none', async () => {
  for (const files of [{}, { './runners.json': listed() }, { './runners.json': '{' }, { './runners.json': 'null' }, { './runners.json': '{"runners":7}' }] as Record<string, string>[]) assert.deepEqual(await carried(beside(files).get), {});
  assert.deepEqual(await carried(() => Promise.reject(new Error('no network'))), {});
});

test('one of a wrong form is passed by, as is one for something else and one whose files no program has', async () => {
  const wrong = [null, 'x', { ...ONE, starts: undefined }, { ...ONE, starts: '../begins.mjs' }, { ...ONE, folder: 'https://example.com' }, { ...ONE, folder: 'runners/../api' }, { ...ONE, files: [] }, { ...ONE, files: [{ name: 'a/b', size: 1 }] }, { ...ONE, files: [{ name: 'a' }] }, { ...ONE, language: '' }, { ...ONE, endings: 'py' }, { ...ONE, endings: ['nobodys'] }];
  assert.deepEqual(await carried(there(...wrong).get), {});
  assert.deepEqual(Object.keys(await carried(there(...wrong, ONE).get)), ['python']);
});

test('a file that is missing or not whole is said by its name, with what to do, and is looked for again the next time', async () => {
  const { files, get } = there(ONE);
  const { python } = await carried(get);
  files['./runners/one/core.wasm'] = 'cor';
  await assert.rejects(python!.begins!(), /^Error: Python 9\.1 could not be begun in the page: core\.wasm is not whole\. Open Moonforge again, and .* \.\/moonforge build\.$/);
  delete files['./runners/one/core.wasm'];
  await assert.rejects(python!.begins!(), /core\.wasm could not be read/);
  files['./runners/one/core.wasm'] = 'core';
  assert.equal((await python!.begins!()).starts, 'begins.mjs');
});
