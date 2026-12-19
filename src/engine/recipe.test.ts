import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drawnAs, given, MOST, putIn, saying, stepsOf } from './recipe.ts';

test('a line is a step, what is after a # is said of it, and a colour is no remark', () => {
  const { steps, problems } = stepsOf('# first\nraster.layer.add   # a new one\n\npaint.brush colour=#ff0000 path=1,2;3,4,0.5 radius=9 # red');
  assert.deepEqual(problems, []);
  assert.deepEqual(steps, [
    { line: 2, id: 'raster.layer.add', words: 'raster.layer.add', path: null },
    { line: 4, id: 'paint.brush', words: 'paint.brush colour=#ff0000 radius=9', path: [[1, 2, 1], [3, 4, 0.5]] },
  ]);
});

test('a stroke with no path, or one that cannot be read, is marked with what to write', () => {
  assert.match(stepsOf('paint.brush').problems[0]!.says, /path=100,100;300,200/);
  assert.match(stepsOf('paint.brush path=1,x').problems[0]!.says, /places written x,y/);
  assert.equal(stepsOf(Array.from({ length: MOST + 5 }, () => 'raster.layer.add').join('\n')).problems.length, 1);
});

test('a value is changed where it stands or added after the last, and what is said of the line stays', () => {
  const text = 'a\nraster.layer.blend mode=screen   # try others';
  assert.equal(saying(text, 2, { mode: 'multiply' }), 'a\nraster.layer.blend mode=multiply   # try others');
  assert.equal(saying(text, 2, { layer: '2' }), 'a\nraster.layer.blend mode=screen layer=2   # try others');
  assert.equal(saying('paint.brush colour=#ff0000', 1, { colour: '#00ff00', radius: '4' }), 'paint.brush colour=#00ff00 radius=4');
  assert.equal(saying('x x0=1 x1=2', 1, { x1: '9' }), 'x x0=1 x1=9');
  assert.equal(saying(text, 9, { mode: 'x' }), text);
  assert.equal(given('paint.brush colour=#ff0000 # colour=x', 'colour'), '#ff0000');
  assert.equal(given('paint.brush', 'radius'), null);
});

test('a command is put in after the step that is looked at, with a place in the middle where it needs one', () => {
  const size = { width: 100, height: 100 };
  assert.deepEqual(putIn('a\nb\n\n', 1, 'raster.layer.add', size), { text: 'a\nraster.layer.add\nb\n\n', line: 2 });
  assert.deepEqual(putIn('a\n\n', 9, 'raster.select.wand', size), { text: 'a\nraster.select.wand x=30 y=30\n\n', line: 2 });
  assert.deepEqual(putIn('', 0, 'paint.eraser', size), { text: 'paint.eraser path=25,60;50,40;75,60', line: 1 });
});

test('a hand on the picture says a path, a box, an outline or a spot, and too little of one says nothing', () => {
  const places = [[10.4, 20], [30, 5], [50, 60]] as const;
  assert.deepEqual(drawnAs('stroke', places), { path: '10,20;30,5;50,60' });
  assert.deepEqual(drawnAs('outline', places), { points: '10,20;30,5;50,60' });
  assert.deepEqual(drawnAs('box', [[50, 60], [10, 20]]), { x0: '10', y0: '20', x1: '50', y1: '60' });
  assert.deepEqual(drawnAs('spot', places), { x: '50', y: '60' });
  assert.deepEqual([drawnAs('box', [[1, 1], [1, 9]]), drawnAs('outline', places.slice(0, 2)), drawnAs('spot', [])], [null, null, null]);
  const long = drawnAs('stroke', Array.from({ length: 5000 }, (_, at) => [at, at] as const))!.path!;
  assert.ok(long.split(';').length <= 81 && long.endsWith('4999,4999') && long.length < 1024);
});
