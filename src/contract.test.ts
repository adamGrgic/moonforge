import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import { begin, seekRun, stepped } from '../../moonglass/src/core/simulation.ts';
import type { SimModel } from '../../moonglass/src/core/simulation.ts';
import { told } from './ask/helper.ts';
import type { Heard } from './contract.ts';
import { contracted, isContract, refusalOf, refusedHeard, refusedMessage } from './contract.ts';

const BALLS = readFileSync(new URL('./player/balls.html', import.meta.url), 'utf8');
/** The player as its build makes it, in short: its own script is the one module. */
const PLAYER = '<!doctype html><html><head><style>x</style></head><body><div id="root"></div><script type="module">player()</script></body></html>';

/**
 * A page shown as the app shows it, its scripts run as a browser runs them, one after another, a script that fails told to
 * whoever listens for errors and the next run all the same; the player's own module is left out. What its stub heard.
 */
function played(page: string): Heard {
  const shown = contracted(PLAYER, page, { theme: 'dark' });
  const listeners: ((event: { message: string }) => void)[] = [];
  const w: Record<string, unknown> = { addEventListener: (what: string, run: (typeof listeners)[number]) => void (what === 'error' && listeners.push(run)) };
  w.window = w;
  const context = createContext(w);
  for (const [, how, words] of shown.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/module/.test(how!)) continue;
    try {
      runInContext(words!, context);
    } catch (error) {
      for (const one of listeners) one({ message: `Uncaught ${(error as Error).name}: ${(error as Error).message}` });
    }
  }
  return (w.simContract as { heard: Heard }).heard;
}

/** A page whose one script is `code`. */
const page = (code: string) => `<script>${code}</script>`;
const GOOD = `{ meta: { params: [{ name: 'rate', kind: 'number', default: 1, range: [0, 5] }], measures: [{ name: 'n' }] }, init: (p, seed) => ({ n: 0, rate: p.rate, random: seed }), step: (s) => ({ ...s, n: s.n + s.rate }), measures: (s) => ({ n: s.n }) }`;

test('a page that calls simContract is a simulation of the contract, and any other page is played as a page', () => {
  assert.equal(isContract(BALLS), true);
  assert.equal(isContract('<canvas></canvas><script>const set = simControls([]); requestAnimationFrame(draw)</script>'), false);
});

test('the page it is played in has the stub and its scripts ahead of the player, and nothing else of the page', () => {
  const shown = contracted(PLAYER, '<h1>A title</h1><script src="far.js"></script><script>simContract({})</script>', { theme: 'light' });
  assert.ok(shown.startsWith('<!doctype html><html><head><style>x</style></head><body><div id="root"></div><script>(function stub'));
  assert.match(shown, /"theme":"light"/);
  assert.match(shown, /<script>simContract\(\{\}\)<\/script><script type="module">player\(\)<\/script>/);
  assert.doesNotMatch(shown, /A title|far\.js/, 'what the player draws is all that is drawn, and nothing is fetched');
  assert.throws(() => contracted('<html></html>', BALLS, {}), /build it again with \.\/moonforge build/);
});

test('a simulation of the contract is played, stepped on and back to the same state, and the same seed replays the same run', () => {
  const heard = played(BALLS);
  const { code, options, problems } = refusalOf(heard);
  assert.deepEqual(problems, []);
  // Made in the page's own realm: compared as it is written.
  assert.equal(JSON.stringify(options), JSON.stringify({ title: 'Bouncing balls', steps: 600, rate: 30, charts: ['height'] }));
  assert.equal(heard.look.theme, 'dark', 'it is played in the look of the app');
  const model = code.model as SimModel<{ balls: { y: number }[]; bounces: number }>;
  const params = { gravity: 9.8, balls: 5, bounce: 0.8 };
  const on = stepped(model, begin(model, params, 7), 120);
  const back = seekRun(model, on, 119);
  assert.deepEqual(back.state, stepped(model, begin(model, params, 7), 119).state, 'a step back is the state of the step before');
  assert.deepEqual(seekRun(model, back, 120).state, on.state, 'and on again, the same state');
  assert.ok(on.state.bounces > 0, 'by then they have bounced');
  assert.deepEqual(stepped(model, begin(model, params, 7), 120).history, on.history, 'the same seed replays the same run');
  assert.notDeepEqual(begin(model, params, 8).state, begin(model, params, 7).state, 'another seed drops them elsewhere');
});

test('the worked example the agent is told keeps to the contract and plays', () => {
  const words = told({ id: 'moonforge', acts: [] } as unknown as Parameters<typeof told>[0], false);
  const example = /<script>\n([\s\S]*?)\n\s*<\/script>/.exec(words)?.[1];
  assert.ok(example, 'the words show a page of the contract');
  const { problems } = refusalOf(played(page(example)));
  assert.deepEqual(problems, []);
});

test("a model that breaks the contract is refused in the kit's sentence, and so is a page that never hands one in", () => {
  const refused = (code: string) => refusalOf(played(page(code))).problems;
  assert.deepEqual(refused(`simContract({ model: { ...${GOOD}, step: (s) => { s.n += 1; return s; } } })`), ['step(state) changed the state it was given at step 0: it is to make a new one.']);
  assert.match(refused(`simContract({ model: { ...${GOOD}, init: (p) => ({ n: Math.random(), rate: 1 }) } })`)[0]!, /^The same seed played otherwise at step 0: a model draws its random numbers from its seed \(drawn\)/);
  assert.deepEqual(refused(`simContract({ model: { ...${GOOD}, measures: () => ({}) } })`), ['measures(state) said no number for n at step 0.']);
  assert.deepEqual(refused(`simContract({ model: ${GOOD}, stage: { kind: '3d' } })`), ['The stage is { kind: "2d", draw }, { kind: "scene", marks } or { kind: "mounted", mount }.']);
  assert.deepEqual(refused('const model = {};'), ['Its script never called simContract({ model, stage }).']);
  assert.deepEqual(refused(`simContract({ model: ${GOOD} }); simContract({ model: ${GOOD} })`), ['Its script called simContract 2 times: it hands in one model, once.']);
  assert.match(refused('simContract({ model: ')[0]!, /^Its script failed: Uncaught SyntaxError/);
  assert.deepEqual(refused(`simContract({ model: ${GOOD}, draw: 1 }, { width: 3 })`), ['simContract is handed model and stage, not draw.', "simContract's options are title, params, seed, at, steps, rate, speeds, charts, not width."]);
  assert.deepEqual(refused(`simContract({ model: ${GOOD} }, { params: { rate: 9 } })`), ['rate is from 0 to 5.']);
});

test("a stage that is a scene is taken with its marks, and refused in the kit's sentence without them", () => {
  const handed = (stage: string) => refusalOf(played(page(`simContract({ model: ${GOOD}, stage: ${stage} })`)));
  const taken = handed("{ kind: 'scene', marks: () => [] }");
  assert.deepEqual(taken.problems, []);
  assert.equal((taken.code.stage as { kind?: string }).kind, 'scene', 'the player is given it as it came');
  assert.deepEqual(handed("{ kind: 'scene' }").problems, ['Give the scene a marks function.']);
});

test('a refusal the frame says is heard with its sentences looked at, and nothing else is one', () => {
  assert.deepEqual(refusedHeard(refusedMessage(['It is wrong.'])), ['It is wrong.']);
  assert.deepEqual(refusedHeard({ moonforge: 'refused', problems: ['Said.', 4, 'x'.repeat(500)] }), ['Said.', 'x'.repeat(400)]);
  assert.equal(refusedHeard({ moonforge: 'sim', state: {} }), null);
  assert.equal(refusedHeard('refused'), null);
});
