import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Program } from './helper.ts';
import { runnable } from './helper.ts';

const one = (name: string, here: boolean, ready: boolean | null, says?: string): Program => ({ name, title: name, here, installed: true, ready, says });

test('run one for me offers what is ready or cannot be asked, says how to sign in what is not, and leaves out what is not here', () => {
  const { ready, signedOut } = runnable([one('ready', true, true), one('unasked', true, null), one('out', true, false, 'sign in'), one('missing', false, null)]);
  assert.deepEqual(ready.map((one) => one.name), ['ready', 'unasked']);
  assert.deepEqual(signedOut.map((one) => [one.name, one.says]), [['out', 'sign in']]);
});

test('a program listed before it was asked how it stands is offered as before', () => {
  const { ready } = runnable([{ name: 'old', title: 'Old', here: true, installed: true }]);
  assert.equal(ready.length, 1);
});
