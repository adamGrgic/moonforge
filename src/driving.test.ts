import { test } from 'node:test';
import assert from 'node:assert/strict';
import { panel as controls } from '../../moonglass/src/core/immediate.ts';
import type { SimDo } from '../../moonglass/src/core/simbridge.ts';
import type { TransportModel } from '../../moonglass/src/core/transport.ts';
import type { Outcome } from './ask/helper.ts';
import { Bench } from './bench.ts';
import type { Simulated } from './driving.ts';
import { drivesOn, simulationSaid } from './driving.ts';

const bench = () => {
  const held = new Map<string, string>();
  return new Bench({ read: (key) => held.get(key) ?? null, write: (key, value) => void held.set(key, value), lasting: true });
};

/** A simulation as the page says it is, which notes what it was asked to do. */
function simulation(done: string[]): Simulated {
  let [playing, speed] = [false, 1];
  const model: TransportModel = { playing: () => playing, play: (on) => void (playing = on), step: () => void done.push('step'), speeds: [0.5, 1, 2], speed: () => speed, setSpeed: (to) => void (speed = to), listen: () => () => {} };
  const panel = controls('Controls', (ui) => ui.slider('heroes', 1, 20, { init: 5 }));
  panel.state.set('heroes', 5);
  return { model, params: [{ name: 'heroes', kind: 'number', default: 5, range: [1, 20, 1] }], presses: ['Pulse'], panel, hud: { able: true, laid: false }, run: null, refused: [], ask: (what: SimDo) => void done.push(what), set: (name, to) => panel.state.set(name, to), press: (name) => void done.push(`press ${name}`), turn: () => void done.push('controls'), turnHud: () => void done.push('page') };
}

/** A simulation of the contract as its player says it is: what it was asked is noted, with its value. */
function contracted(done: unknown[], refused: string[] = []): Simulated {
  const model: TransportModel = { playing: () => false, play: () => {}, step: () => void done.push('step'), speeds: [1, 2], speed: () => 1, setSpeed: () => {}, listen: () => () => {} };
  const run = { at: 40, length: 600, seed: 7, params: [{ name: 'gravity', kind: 'number' as const, default: 9.8, range: [1, 20] as [number, number] }], values: { gravity: 4 }, measures: { height: 2.5, bounces: 3 } };
  return { model, params: run.params, presses: [], panel: null, hud: { able: false, laid: false }, run, refused, ask: (what: SimDo, value?: number) => void done.push(value === undefined ? what : [what, value]), set: (name, to) => void done.push(['set', name, to]), press: () => {}, turn: () => {}, turnHud: () => {} };
}

function driving(sim: Simulated | null = null) {
  const on = bench();
  const done: string[] = [];
  const slid = controls('Sliders', (ui) => (ui.slider('glow', 0, 1, { init: 0.6 }), ui.toggle('time goes on', true))).state;
  const acts = drivesOn({
    bench: on,
    check: async () => void (done.push('check'), on.checkProgram()),
    // As Run and Ctrl+Enter: a cell in focus where there is one to run, here the program that is open.
    run: () => (on.source ? (done.push('run'), true) : false),
    sliders: [{ name: 'glow', least: 0, most: 1 }, { name: 'time goes on', flag: true }],
    slid,
    simulation: () => sim,
    open: (panel) => void done.push(`open ${panel}`),
  });
  const act = (name: string, given: Record<string, unknown> = {}): Outcome => {
    try {
      return acts.find((one) => one.name === name)!.run(given, { project: 'first', open: true });
    } catch (error) {
      return (error as Error).message;
    }
  };
  return { on, done, slid, act };
}

test('the run of the code worked on is played and paused, and made faster and slower, as its bar does', () => {
  const { on, act } = driving();
  assert.equal(act('play', { on: true }), undefined);
  assert.equal(on.run.playing(), true);
  act('play', { on: false });
  assert.equal(on.run.playing(), false);
  act('play');
  assert.equal(on.run.playing(), true, 'with nothing said, it turns');
  on.run.play(false);
  const at = on.run.speed();
  assert.match((act('speed', { to: 'faster' }) as { done: string }).done, /It goes at/);
  assert.ok(on.run.speed() > at);
  act('speed', { to: 'slower' });
  assert.equal(on.run.speed(), at);
  assert.match(String(act('speed', { to: 'fast' })), /faster, slower or one of/);
  assert.match(String(act('play', { on: 'maybe' })), /on or off/);
});

test('what cannot be played is said: code with something wrong in it has no run', () => {
  const { on, act } = driving();
  on.write('loop', 'ad t0');
  assert.match(String(act('play', { on: true })), /nothing to play/);
});

test('the answer is checked as Check my answer does, and the agent is told what it found', async () => {
  const { act, done } = driving();
  const came = act('check') as { asked: string; then: Promise<unknown> };
  assert.equal(came.asked, 'It is being checked.');
  assert.match(((await came.then) as { done: string }).done, /^(It is right|Not yet): /);
  assert.deepEqual(done, ['check']);
});

test('the cell in focus is run as Run and Ctrl+Enter run it, a program with its output opened; with nothing to run it says so', () => {
  const { on, act, done } = driving();
  assert.equal(act('run'), 'There is nothing here to run.');
  const program = on.tree.add('program', 'count.py', null, { text: 'print(1)' });
  on.open(program.id);
  assert.equal(act('run'), undefined);
  assert.deepEqual(done, ['run', 'open output']);
});

test('a slider is moved within its range, a switch turned, and anything else said', () => {
  const { slid, act, done } = driving();
  assert.equal(act('slide', { name: 'glow', value: 0.9 }), undefined);
  assert.equal(slid.get('glow', 0), 0.9);
  act('slide', { name: 'time goes on', value: false });
  assert.equal(slid.get('time goes on', true), false);
  assert.match(String(act('slide', { name: 'glow', value: 3 })), /glow is a number from 0 to 1, and not 3/);
  assert.match(String(act('slide', { name: 'size', value: 1 })), /There is no slider called size\. There are glow, time goes on/);
  assert.deepEqual(done, ['open sliders', 'open sliders']);
});

test('a simulation is played, stepped, started again and sped up as its bar does, and what it names is set and pressed', () => {
  const done: string[] = [];
  const sim = simulation(done);
  const { act } = driving(sim);
  act('sim', { do: 'play' });
  assert.equal(sim.model.playing(), true);
  act('sim', { do: 'pause' });
  assert.equal(sim.model.playing(), false);
  act('sim', { do: 'faster' });
  assert.equal(sim.model.speed(), 2);
  act('sim', { do: 'step' });
  act('sim', { do: 'again' });
  act('sim', { do: 'controls' });
  act('sim', { set: 'heroes', value: 12 });
  assert.equal(sim.panel!.state.get('heroes', 0), 12);
  act('sim', { press: 'Pulse' });
  assert.deepEqual(done, ['step', 'restart', 'controls', 'press Pulse']);
  assert.match(String(act('sim', { set: 'heroes', value: 40 })), /heroes is a number from 1 to 20/);
  assert.match(String(act('sim', { set: 'towers', value: 1 })), /It names nothing called towers\. It names heroes/);
  assert.match(String(act('sim', { press: 'Boom' })), /nothing to press called Boom/);
  assert.match(String(act('sim', { do: 'dance' })), /Say what it is to do: do=play, do=pause/);
  assert.match(simulationSaid(sim), /It is paused, at speed 2\. What it names, for act=sim set=NAME value=…: heroes \(1 to 20, now 12\)\. What it can be pressed for, by act=sim press=NAME: Pulse\./);
});

test('a simulation of the contract is stepped back, given a seed, sent to a step and has its parameter set, as its player does', () => {
  const done: unknown[] = [];
  const { act } = driving(contracted(done));
  act('sim', { do: 'step' });
  act('sim', { do: 'back' });
  act('sim', { seed: 9 });
  act('sim', { at: 300 });
  act('sim', { set: 'gravity', value: 12 });
  assert.deepEqual(done, ['step', 'back', ['seed', 9], ['seek', 0.5], ['set', 'gravity', 12]]);
  assert.match(String(act('sim', { seed: -1 })), /The seed is a whole number from 0, and not -1/);
  assert.match(String(act('sim', { at: 601 })), /The step is a whole number from 0 to 600/);
  assert.match(String(act('sim', { set: 'gravity', value: 40 })), /gravity is a number from 1 to 20/);
  assert.match(String(act('sim', { do: 'controls' })), /its own Parameters panel/);
  const said = simulationSaid(contracted([]));
  assert.match(said, /It is a model of the contract, paused at step 40 of 600, with seed 7, at speed 1\. Its measures now: height 2\.5, bounces 3\./);
  assert.match(said, /gravity \(1 to 20, now 4\)\. act=sim do=back steps it back exactly, at=N goes to step N, and seed=N/);
});

test('a page cannot be stepped back or given a seed, and one of the contract that was refused says why', () => {
  const { act } = driving(simulation([]));
  assert.match(String(act('sim', { do: 'back' })), /This simulation is a page: it has no steps to go back to and no seed\. One written to the contract \(simContract\) has both\./);
  assert.match(String(act('sim', { seed: 3 })), /is a page/);
  const refused = contracted([], ['step(state) changed the state it was given at step 0: it is to make a new one.']);
  assert.match(String(driving(refused).act('sim', { do: 'play' })), /^It does not play: step\(state\) changed the state/);
  assert.match(simulationSaid(refused), /It does not keep to the contract, and does not play: step\(state\) changed .* Write it again to the contract, and attach it again\./);
});

test('with no simulation open, the agent is told so', () => {
  const { act } = driving();
  assert.equal(act('sim', { do: 'play' }), 'No simulation is open.');
  assert.equal(simulationSaid(null), '');
});
