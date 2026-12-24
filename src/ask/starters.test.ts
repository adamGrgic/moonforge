import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startersFor } from './starters.ts';

test('a lesson with code is offered four starters, the line in focus put into the one that names it', () => {
  assert.deepEqual(startersFor('assembly', 6), ['Explain this lesson step by step', 'What does line 6 do?', 'Give me a harder version of this exercise', 'Show me where this is used in real work']);
});

test('the line is the first where none is in focus, and a blank tab is offered one general line', () => {
  assert.equal(startersFor('program', null)[1], 'What does line 1 do?');
  assert.deepEqual(startersFor('blank', null), ['What should I learn first?']);
});

test('a lesson’s own starters come after, and no more than four are offered', () => {
  assert.deepEqual(startersFor('blank', null, ['Why is the sky dark?']), ['What should I learn first?', 'Why is the sky dark?']);
  assert.equal(startersFor('assembly', 1, ['One more']).length, 4);
});
