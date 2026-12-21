import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import type { Done, Engine } from './cook.ts';
import { cook, samplesOf, SIDE } from './cook.ts';
import { Kitchen } from './kitchen.ts';
import { RECIPES } from './tried.ts';
import type { Command } from './recipe.ts';
import { byHand, drawnAs, putIn, saying, stepsOf } from './recipe.ts';
import type { ToWorker } from './worker.ts';

const done = (at: number, ok = true): Done => ({ at, ok, said: ok ? 'Done.' : 'No.', took: 1, made: 1, width: 4, height: 4, layers: [], active: null, selected: '', picture: null });
/** A kitchen with a worker that answers as it is told to. */
function rig() {
  const asked: ToWorker[] = [];
  const worker = { onmessage: null as ((event: { data: unknown }) => void) | null, onerror: null, ended: false, postMessage: (one: ToWorker) => void asked.push(one), terminate() { this.ended = true; } };
  const kitchen = new Kitchen(() => {}, () => () => {}, () => worker as unknown as Worker);
  const say = (data: unknown) => worker.onmessage!({ data });
  const over = (fail = -1) => {
    const { run, steps } = asked.at(-1)!;
    for (const at of steps.keys()) if (fail < 0 || at <= fail) say({ run, done: done(at, at !== fail) });
    say({ run, over: true });
  };
  return { asked, worker, kitchen, say, over };
}
const recipe = (n: number) => Array.from({ length: n }, (_, at) => `step.${at}`).join('\n');

test('what is seen is the end of a recipe, and stays at the step that was chosen as it is written in', () => {
  const { kitchen, over } = rig();
  kitchen.cook(recipe(4));
  over();
  assert.equal(kitchen.play.at, 4);
  kitchen.cook(recipe(5));
  over();
  assert.equal(kitchen.play.at, 5);
  kitchen.lookAt(2);
  assert.equal(kitchen.step!.id, 'step.1');
  kitchen.cook(recipe(6));
  over();
  assert.equal(kitchen.play.at, 2);
  kitchen.goTo(6);
  kitchen.cook(`${recipe(6)}\nlast`);
  over();
  assert.equal(kitchen.play.at, 6);
  kitchen.cook(recipe(3), true);
  over();
  assert.equal(kitchen.play.at, 3);
});

test('however fast it changes one run is asked for at a time, and the newest words after it', () => {
  const { kitchen, over, asked } = rig();
  for (const n of [1, 2, 3, 4]) kitchen.cook(recipe(n));
  assert.equal(asked.length, 1);
  over();
  assert.deepEqual(asked.map((one) => one.steps.length), [1, 4]);
  over();
  assert.equal(kitchen.done.length, 4);
  kitchen.cook(recipe(4));
  assert.equal(asked.length, 2);
});

test('what the engine refuses is marked on its line, and what was done before it is there', () => {
  const { kitchen, over } = rig();
  kitchen.cook(`# a\n${recipe(4)}`);
  over(2);
  assert.deepEqual([kitchen.done.length, kitchen.play.at, kitchen.problems], [2, 2, [{ line: 4, says: 'No.' }]]);
});

test('an engine that stops inside a step is said on that step, and another is started for the next', () => {
  const { kitchen, say, asked, worker } = rig();
  kitchen.cook(recipe(2));
  say({ run: asked[0]!.run, done: done(0) });
  say({ run: asked[0]!.run, over: true, stopped: 'unreachable' });
  assert.match(kitchen.problems[0]!.says, /stopped in the middle of this: unreachable/);
  assert.equal(kitchen.problems[0]!.line, 2);
  assert.ok(worker.ended);
  kitchen.cook(recipe(1));
  assert.equal(asked.length, 2);
});

test('with no engine the recipe is there all the same, and why is said', () => {
  const kitchen = new Kitchen(() => {}, () => () => {}, () => { throw new Error('no worker here'); });
  kitchen.cook(recipe(2));
  assert.deepEqual([kitchen.none, kitchen.steps.length, kitchen.done.length], ['no worker here', 2, 0]);
});

test('a stroke is as many samples as a hand would give, each later than the one before', () => {
  const samples = samplesOf([[0, 0, 0], [60, 0, 1]]);
  assert.equal(samples.length, 11 * 6);
  assert.deepEqual([...samples.slice(0, 2), ...samples.slice(-6, -4)], [0, 0, 60, 0]);
  assert.ok(samples[5]! < samples[11]!);
});

// The engine itself, where it has been built (src/engine/build.sh).
const built = new URL('../../dist/engine/', import.meta.url);
test('every recipe that comes is done by the engine whole, and every command there is can be put into one', { skip: existsSync(new URL('rocketfactory_wasm.js', built)) ? false : 'rocketfactory’s engine is not built here' }, async () => {
  const module = (await import(new URL('rocketfactory_wasm.js', built).href)) as { default(from: unknown): Promise<unknown>; Engine: new (kept: number) => Engine; manifest(): string };
  await module.default({ module_or_path: readFileSync(new URL('rocketfactory_wasm_bg.wasm', built)) });
  const run = (text: string): Done[] => {
    const all: Done[] = [];
    const engine = new module.Engine(512);
    const { steps, problems } = stepsOf(text);
    assert.deepEqual(problems, [], text);
    cook(engine, steps, (one) => void all.push(one));
    engine.free();
    return all;
  };
  const sum = (one: Done) => new Uint8Array(one.picture!.data).reduce((all, at) => all + at, 0);
  for (const { id, kind, start } of RECIPES) {
    if (kind !== 'recipe') continue;
    const all = run(start);
    assert.deepEqual(all.filter((one) => !one.ok).map((one) => `${id}: ${one.said}`), []);
    assert.equal(all.length, stepsOf(start).steps.length);
    assert.notEqual(sum(all.at(-1)!), sum(all[0]!), `${id} changes the picture`);
  }
  const { steps } = stepsOf(RECIPES[1]!.start);
  assert.ok(steps.length && run(RECIPES[1]!.start)[1]!.selected.startsWith('M'));
  const open = 'raster.document.open-test-image width=300 height=200';
  const commands = (JSON.parse(module.manifest()) as { handle: Command[] }).handle.filter((one) => /^(raster|paint)\./.test(one.id) && !one.id.endsWith('.export'));
  assert.ok(commands.length >= 25, `${commands.length}`);
  for (const { id } of commands) {
    // Each where it has something to be done to.
    const before = [open, 'raster.layer.add', 'raster.select.marquee x0=20 y0=20 x1=200 y1=150', ...(id.endsWith('mask-remove') ? ['raster.layer.mask'] : []), ...(id.endsWith('redo') ? ['raster.history.undo'] : []), ...(id.endsWith('choose') ? [] : [])].join('\n');
    const put = putIn(before, 99, id, { width: 300, height: 200 });
    const all = run(put.text);
    assert.ok(all.at(-1)!.ok, `${id}: ${all.at(-1)!.said}`);
    const how = byHand(id);
    if (how) assert.ok(run(saying(put.text, put.line, drawnAs(how, [[30, 30], [90, 40], [80, 120]])!)).at(-1)!.ok, `${id} by hand`);
  }
  assert.deepEqual(run(`${open}\nraster.layer.blend mode=wrong`).map((one) => one.ok), [true, false]);
  const large = run('raster.document.open-test-image width=4096 height=2048')[0]!;
  assert.deepEqual([large.width, large.picture!.width, large.picture!.height], [4096, SIDE, SIDE / 2]);
});

test('a recipe opened while the one before is still being carried out is seen at its end, whatever was looked at in between', () => {
  const { kitchen, over } = rig();
  kitchen.cook(recipe(4));
  over();
  kitchen.cook(`${recipe(4)}\nmore`);
  // Another is opened before that is over, and the keyboard is put in its first line.
  kitchen.cook(recipe(7), true);
  over();
  kitchen.lookAt(0);
  over();
  assert.deepEqual([kitchen.play.at, kitchen.done.length], [7, 7]);
});

test('the line a step is put in at is of the words it was put into, and not of those still being carried out', () => {
  const { kitchen, over } = rig();
  kitchen.cook(recipe(4));
  over();
  kitchen.cook(`# two lines\n# of why\n${recipe(4)}`);
  kitchen.goTo(2);
  kitchen.cook(`step.0\nnew\n${recipe(4)}`);
  over();
  over();
  assert.equal(kitchen.play.at, 2);
});
