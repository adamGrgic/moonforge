import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyOf } from './family.ts';

test('an agent’s family is the first word of its program’s title, and a title of one word is itself', () => {
  assert.equal(familyOf('Stand-in Agent'), 'Stand-in');
  assert.equal(familyOf('  Some Program Here '), 'Some');
  assert.equal(familyOf('Solo'), 'Solo');
  assert.equal(familyOf(''), '');
});
