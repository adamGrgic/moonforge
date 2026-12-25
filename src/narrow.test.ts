import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pressed, viewShown } from './narrowed.ts';

test('Ask is the view in front whenever its column is open, whatever was chosen before', () => {
  assert.equal(viewShown('lesson', true), 'ask');
  assert.equal(viewShown('output', true), 'ask');
});

test('with Ask closed the view chosen is shown, and the lesson where Ask was chosen but has gone', () => {
  assert.equal(viewShown('lesson', false), 'lesson');
  assert.equal(viewShown('output', false), 'output');
  assert.equal(viewShown('ask', false), 'lesson');
});

test("the foot's Ask opens Ask's column, or leaves it open; Lesson and Output close it where it is open", () => {
  assert.deepEqual(pressed('ask', false), { chosen: 'ask', ask: 'open' });
  assert.deepEqual(pressed('ask', true), { chosen: 'ask', ask: null });
  assert.deepEqual(pressed('lesson', true), { chosen: 'lesson', ask: 'close' });
  assert.deepEqual(pressed('output', true), { chosen: 'output', ask: 'close' });
  assert.deepEqual(pressed('output', false), { chosen: 'output', ask: null });
});
