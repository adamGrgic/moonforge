// The controls of a gadget in a lesson (docs/decisions/0047), held without a page: they are made from what its run says, a change is sent
// into its frame, and it goes on if it was playing. The frame here is one of the test's own, which stops at a change as the kit's does.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORD } from './clock.ts';
import { contracted, GADGET } from './contract.ts';
import { Playing } from './playing.ts';
import { asGadgets, visualsIn, withoutVisuals } from './visuals.ts';

const PARAMS = [
  { name: 'a', kind: 'number', default: 1, range: [-2, 2, 0.1], says: 'Wider or narrower' },
  { name: 'move', kind: 'choice', default: 'own', options: ['own', 'turn'], says: 'Yours, or a ready one' },
];
/** A frame that plays a run of the contract: what it is sent waits in `sent` until it answers. */
function framed(gadget: boolean) {
  const one = new Playing({ gadget });
  const sent: Record<string, unknown>[] = [];
  const run = { playing: true, at: 3, values: { a: 1, move: 'own' } as Record<string, unknown> };
  const contentWindow = { postMessage: (said: Record<string, unknown>) => void sent.push(said) };
  one.frame.current = { contentWindow } as unknown as HTMLIFrameElement;
  const says = () => one.hear({ source: contentWindow as unknown as Window, data: { [WORD]: 'sim', state: { playing: run.playing, step: 3, speed: 1, n: 600, speeds: [1, 2], run: { at: run.at, length: 600, seed: 1, params: PARAMS, values: { ...run.values }, measures: {} } } } });
  /** Does the next thing it was sent, as the kit's player does: a change stops it. */
  const does = () => {
    const next = sent.shift()!;
    if (next.do === 'set') (run.values[String(next.name)] = next.to), (run.playing = false), (run.at = 0);
    if (next.do === 'play') run.playing = true;
    says();
  };
  says();
  return { one, sent, run, says, does };
}
const doing = (sent: readonly Record<string, unknown>[]) => sent.map((one) => (one.do === 'set' ? `${one.do} ${String(one.name)} ${String(one.to)}` : String(one.do)));

test('a gadget’s controls are made from what its run says, and a simulation that is none has none here', () => {
  const { one } = framed(true);
  assert.ok(one.panel, 'its sliders are there');
  assert.deepEqual(one.params.map(({ name, says }) => [name, says]), [['a', 'Wider or narrower'], ['move', 'Yours, or a ready one']]);
  assert.deepEqual([one.panel!.state.get('a', 0), one.panel!.state.get('move', '')], [1, 'own']);
  assert.equal(framed(false).one.panel, null);
});

test('a change is sent, and the run goes on if it was playing and stays still if it was paused', () => {
  const { one, sent, run, does, says } = framed(true);
  one.panel!.state.set('a', 1.5);
  assert.deepEqual(doing(sent), ['set a 1.5', 'play']);
  does();
  does();
  assert.deepEqual([run.playing, run.values.a, one.panel!.state.get('a', 0)], [true, 1.5, 1.5]);
  run.playing = false;
  says();
  one.panel!.state.set('move', 'turn');
  assert.deepEqual(doing(sent), ['set move turn'], 'paused, it is not asked to play');
  does();
  assert.equal(run.playing, false);
});

test('a gadget whose run has come to its end plays again as a slider is moved, and one paused at its last step but one does not', () => {
  for (const [at, plays] of [[600, true], [599, false]] as const) {
    const { one, sent, run, does, says } = framed(true);
    run.playing = false;
    run.at = at;
    says();
    one.panel!.state.set('move', 'turn');
    while (sent.length) does();
    assert.deepEqual([run.playing, run.values.move], [plays, 'turn']);
  }
});

test('a slider dragged quickly is never pulled back, and the run goes on after the last of it', () => {
  const { one, sent, run, does, says } = framed(true);
  one.panel!.state.set('a', 1.1);
  // What it says from before the change is no news, and what it says between the change and going on is no pause of the person's.
  says();
  assert.equal(one.panel!.state.get('a', 0), 1.1);
  does();
  assert.equal(run.playing, false);
  one.panel!.state.set('a', 1.2);
  while (sent.length) does();
  assert.deepEqual([run.playing, run.values.a, one.panel!.state.get('a', 0)], [true, 1.2, 1.2]);
});

test('the sliders show what the run has, also where it was set from elsewhere, and nothing is sent back for that', () => {
  const { one, sent, run, says } = framed(true);
  run.values.a = -0.7;
  says();
  assert.equal(one.panel!.state.get('a', 0), -0.7);
  assert.deepEqual(sent, []);
});

test('a simulation that is no gadget is asked what it was asked before, and nothing more', () => {
  const { one, sent } = framed(false);
  one.set('a', 2);
  assert.deepEqual(doing(sent), ['set a 2']);
});

test('a sim gadget is found as a simulation, is not among the words, and is drawn under a name of its own; any other is as it was', () => {
  const words = 'Look.\n\n```sim gadget\n// It moves.\nx();\n```\n\n```sim\n// It plays.\ny();\n```\n';
  assert.deepEqual(visualsIn(words), [{ kind: 'sim', text: '// It moves.\nx();', gadget: true }, { kind: 'sim', text: '// It plays.\ny();' }]);
  assert.equal(withoutVisuals(words).trim(), 'Look.');
  assert.equal(asGadgets(words), words.replace('```sim gadget', '```gadget'));
});

test('a gadget’s page says it is one before its own script, and its player then lays out its stage alone', () => {
  const page = contracted('<body><script type="module">play()</script>', `<script>${GADGET}</script><script>simContract({})</script>`, {});
  assert.ok(page.indexOf(GADGET) > 0 && page.indexOf(GADGET) < page.indexOf('simContract({})'));
  const player = readFileSync(new URL('./player/main.tsx', import.meta.url), 'utf8');
  assert.match(player, /heard\?\.gadget\s*\? dock\(\{ \.\.\.group\('main', \['stage'\]\), strip: false \}\)/);
});

test('a gadget’s player has no bar, tab or head round its picture, and says so before it is put up; any other simulation’s has them', () => {
  const player = readFileSync(new URL('./player/main.tsx', import.meta.url), 'utf8');
  const says = player.indexOf("if (heard?.gadget) document.documentElement.dataset.gadget = '';");
  assert.ok(says > 0 && says < player.indexOf('mountTemplate(simulation'));
  assert.equal(player.match(/strip: false/g)?.length, 1);
  assert.match(player, /: innerWidth < NARROW\s*\? dock\(split\('s-mid', 'column', \{ secondPx: 260 \}, group\('main', \['stage'\]\), group\('below', \['measures', 'parameters'\]\)\)\)\s*: null;/);
  const css = readFileSync(new URL('./player/app.css', import.meta.url), 'utf8');
  assert.match(css, /:root\[data-gadget\] \.tpl \.mg-topbar,\s*:root\[data-gadget\] \.sim-stage-head \{\s*display: none;/);
  assert.match(css, /:root\[data-gadget\] \.sim-stage \{\s*grid-template-rows: minmax\(0, 1fr\) auto;/);
  for (const line of css.split('\n').filter((one) => /\.(tpl|mg-|sim-)/.test(one) && !one.startsWith('@import'))) assert.match(line, /^:root\[data-gadget\] /, 'nothing of the kit is changed for any other');
});

test('a gadget’s controls are as tall as a finger on a phone, and never wider than their column', () => {
  const css = readFileSync(new URL('./app.css', import.meta.url), 'utf8');
  assert.match(css, /@media \(pointer: coarse\), \(max-width: 600px\) \{\s*\.nb-gadget :is\(input, select, button\) \{\s*min-height: 44px;/);
  assert.match(css, /\.nb-gadget :is\(input, select\) \{\s*max-width: 100%;/);
});
