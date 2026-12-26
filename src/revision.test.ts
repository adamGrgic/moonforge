import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bothIn, revisionOf } from './revision.ts';

// The server's own test of the same name reads the same examples (server/tests/suite/main.rs).
test('The page and the server work out the same revision.', () => {
  const all = JSON.parse(readFileSync(new URL('../server/tests/revisions.json', import.meta.url), 'utf8')) as { text: string; revision: string }[];
  assert.deepEqual(all.map((one) => ({ text: one.text, revision: revisionOf(one.text) })), all);
});

test('equal texts have one revision, and texts that differ in one letter have others', () => {
  const text = 'li t0, 5\n'.repeat(400);
  assert.equal(revisionOf(text), revisionOf([...text].join('')));
  const all = new Set([text, ...Array.from({ length: 2000 }, (_, at) => `${text.slice(0, at)}x${text.slice(at + 1)}`)].map(revisionOf));
  assert.equal(all.size, 2001);
});

test('what two changed in different places is put together, whichever is said first', () => {
  const both = (from: string, mine: string, theirs: string) => {
    assert.equal(bothIn(from, mine, theirs), bothIn(from, theirs, mine));
    return bothIn(from, mine, theirs);
  };
  assert.equal(both('a\nb\nc', 'A\nb\nc', 'a\nb\nC'), 'A\nb\nC');
  assert.equal(both('a\nb\nc', 'a\nb\nc\nd', 'x\na\nb\nc'), 'x\na\nb\nc\nd');
  assert.equal(both('a\nb', 'a\nB', 'a\nb\nc'), 'a\nB\nc', 'a line put in right after one that was changed');
  assert.equal(both('a\nb', 'a\nB', 'a\nx\nb'), 'a\nx\nB', 'and right before it');
  assert.equal(both('a\nb\nc\nd', 'a\nd', 'a\nb\nc\nd\ne'), 'a\nd\ne');
  assert.equal(both('a\nb\nc', 'A\nb\nC', 'A\nb\nc'), 'A\nb\nC', 'what both changed the same is changed once');
  assert.equal(both('a', 'a', 'b'), 'b');
  assert.equal(both('a', 'b', 'b'), 'b');
});

test('what two changed in the same place is not put together', () => {
  for (const [from, mine, theirs] of [['a\nb\nc', 'a\nB\nc', 'a\nx\nc'], ['a\nb\nc', 'a\nc', 'a\nB\nc'], ['a\nb', 'a\nx\nb', 'a\ny\nb'], ['a', 'a\nx', 'a\ny'], ['', 'x', 'y'], ['a\nb\nc\nd', 'x', 'a\nb\nC\nd']] as const) {
    assert.equal(bothIn(from, mine, theirs), null, JSON.stringify([from, mine, theirs]));
    assert.equal(bothIn(from, theirs, mine), null);
  }
});

test('texts too long to be compared line by line are put together by their ends, and else refused', () => {
  const lines = Array.from({ length: 5000 }, (_, at) => `line ${at}`);
  const all = (change: (line: string, at: number) => string) => lines.map(change).join('\n');
  const from = all((line) => line);
  const many = all((line, at) => (at > 10 && at < 4990 && at % 2 ? `${line} mine` : line));
  assert.equal(bothIn(from, many, `first\n${from}`), `first\n${many}`);
  assert.equal(bothIn(from, many, all((line, at) => (at === 2000 ? 'theirs' : line))), null);
});
