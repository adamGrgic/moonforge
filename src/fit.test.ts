import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answering, widest, zoomFor } from './fit.ts';

test('a page is larger on a larger screen, never smaller than it is, and all of it keeps to the screen', () => {
  assert.deepEqual([zoomFor(1920, 1080), zoomFor(1200, 700), zoomFor(800, 600), zoomFor(5120, 2880)], [1.55, 1, 1, 2.5]);
});

test('it is as wide as it may be with nothing of it under the edge', async () => {
  // A picture five by three over its buttons and words.
  const game = async (width: number) => Math.ceil(width * 0.6) + 170;
  const best = await widest(1240, 697, game);
  assert.ok((await game(best)) <= 698 && (await game(best + 9)) > 698, String(best));
  assert.equal(await widest(1240, 697, async () => 697), 1240, 'one that fills what it is given has all of it');
  assert.equal(await widest(1240, 697, async (width) => 900_000 / width), 1240, 'words alone are only taller when narrower');
  assert.equal(await widest(300, 100, game), 300);
});

test('what is put into a page to ask its size changes nothing of it', () => assert.match(answering('<p>a'), /<p>a<script>addEventListener/));
