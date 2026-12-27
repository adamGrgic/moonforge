import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Came } from '../program.ts';
import type { Asks, Takes } from './turned.ts';
import { turned } from './turned.ts';

const ONE = { language: 'One', endings: ['py'], folder: 'runners/one', turns: 'turns.js', stands: 'which stands in for a thing' };
const saying = (said: unknown, ok = true): Asks => () => Promise.resolve({ ok, json: () => Promise.resolve(said) });
const listed = (...runners: unknown[]) => saying({ runners });
const none: Takes = () => Promise.reject(new Error('nothing is taken in'));
/** What turns a program, made up: one with a ! in it is refused at line 3. */
const translated = (code: string) => (code.includes('!') ? { says: 'No “!” here.', line: 3 } : { code: `(print) => print(${JSON.stringify(code)})`, notes: ['Know this.'] });

test('a language the build brought a translator for is there by its id, and the module is taken in once, as a program is first looked at', async () => {
  const taken: string[] = [];
  const all = await turned(listed(ONE), (at) => (taken.push(at), Promise.resolve({ translated })));
  const one = all['python']!;
  assert.deepEqual([Object.keys(all), one.by, one.stands, taken], [['python'], 'One', 'which stands in for a thing', []]);
  assert.deepEqual(await one.begins!(), {}, 'the frame’s own worker runs it, and needs nothing');
  assert.deepEqual(await one.runs!('a'), { text: 'self[\'run what was turned\']((print) => print("a"));', notes: ['Know this.'] });
  assert.deepEqual(taken, ['./runners/one/turns.js']);
});

test('a program that is refused comes back as one that could not be built, with its line', async () => {
  const { python } = await turned(listed(ONE), () => Promise.resolve({ translated }));
  const came = (await python!.runs!('!')) as Came;
  assert.deepEqual([came.stage, came.errors, came.exit, came.output], ['build', 'line 3: error: No “!” here.', 1, '']);
});

test('a build with no list, or one that cannot be read, has none, and one of a wrong form or for something else is passed by', async () => {
  const unread: Asks[] = [listed(), saying(null), saying({ runners: 7 }), saying({ runners: [ONE] }, false), () => Promise.reject(new Error('no network'))];
  for (const ask of unread) assert.deepEqual(await turned(ask, none), {});
  const wrong = [null, 'x', { ...ONE, turns: undefined }, { ...ONE, turns: '../turns.js' }, { ...ONE, folder: 'https://example.com' }, { ...ONE, folder: 'runners/../api' }, { ...ONE, language: '' }, { ...ONE, endings: 'py' }, { ...ONE, endings: ['nobodys'] }, { ...ONE, stands: 7 }];
  assert.deepEqual(await turned(listed(...wrong), none), {});
  assert.deepEqual(Object.keys(await turned(listed(...wrong, ONE), none)), ['python']);
});

test('a module that cannot be read is said in a sentence with what to do, and is asked for again the next time', async () => {
  let isThere = false;
  const { python } = await turned(listed(ONE), () => (isThere ? Promise.resolve({ translated }) : Promise.reject(new Error('404'))));
  assert.deepEqual(await python!.begins!(), {}, 'what is only made ready says nothing');
  await assert.rejects(async () => python!.runs!('a'), /^Error: What runs One in the page could not be read\. Open Moonforge again, and .* \.\/moonforge build\.$/);
  isThere = true;
  assert.ok(await python!.runs!('a'));
});
