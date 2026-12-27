import { afterEach, test } from 'node:test';
import assert from 'node:assert/strict';
import { Helper } from './helper.ts';

const programs = [
  { name: 'standin', title: 'Stand-in Agent', here: true, installed: true },
  { name: 'other', title: 'Other Agent', here: true, installed: true },
];
const looked = (program: string, chosen: string) => ({ on: { program, own: false, state: 'listening', chosen }, programs, messages: [], room: 'ask' });

/** What the page asked of its server, each answered as the test says and when it says. */
interface Asked {
  what: string;
  body: string;
  answer: (said: unknown, status?: number) => Promise<void>;
}
const real = { fetch: globalThis.fetch, EventSource: globalThis.EventSource };
afterEach(() => void Object.assign(globalThis, real));

/** All that waits on nothing more is done. */
const settled = () => new Promise<void>((done) => setTimeout(done, 0));

async function rig() {
  const asked: Asked[] = [];
  Object.assign(globalThis, {
    EventSource: class {},
    fetch: (path: string, { method, body }: { method: string; body?: string }) =>
      new Promise((done) =>
        asked.push({
          what: `${method} ${path.replace(/^\/api|\?.*$/g, '')}`,
          body: body ?? '',
          answer: (said, status = 200) => (done(new Response(JSON.stringify(said), { status })), settled()),
        }),
      ),
  });
  const talked: string[] = [];
  const helper = new Helper({ id: 'app', project: () => 'first', role: '', screen: () => '', listen: () => () => {}, acts: [], talks: (part) => void talked.push(part) });
  const waits = (what: string): Asked => {
    const at = asked.findIndex((one) => one.what === what);
    assert.ok(at >= 0, `${what} is asked, of ${asked.map((one) => one.what).join(', ')}`);
    return asked.splice(at, 1)[0]!;
  };
  helper.arrived({ how: 'in', agent: true, kept: null });
  await waits('GET /ask').answer(looked('standin', 'deep'));
  return { helper, asked, waits, talked };
}

test('what is said in the conversation of a part is told to the app, by that part, and nothing is before it is said', async () => {
  const { helper, waits, talked } = await rig();
  assert.deepEqual(talked, []);
  const sent = helper.send('What is this?');
  await settled();
  await waits('PUT /ask/screen').answer({});
  await waits('POST /ask/say').answer({});
  assert.deepEqual([await sent, talked], [true, ['first']]);
});

test('the one pressed is shown at once as on its way, and once it is ready all that is shown is the one answer it came with', async () => {
  const { helper, asked, waits } = await rig();
  const switched = helper.switchTo('other');
  assert.deepEqual([helper.title, helper.coming?.name, helper.how], ['Other Agent', 'other', 'listening']);
  await waits('POST /ask/connect').answer(looked('other', 'other-6'));
  await switched;
  assert.deepEqual([helper.title, helper.coming, helper.on?.chosen, helper.trouble], ['Other Agent', null, 'other-6', null]);
  assert.deepEqual(asked.map((one) => one.what), [], 'nothing is asked before it or after it');
});

test('a look asked for before the switch was done, and answered after it, does not bring the old one back', async () => {
  const { helper, waits } = await rig();
  void helper.again();
  const old = waits('GET /ask');
  helper.busy = false;
  const switched = helper.switchTo('other');
  await waits('POST /ask/connect').answer(looked('other', 'other-6'));
  await switched;
  await old.answer(looked('standin', 'deep'));
  assert.deepEqual([helper.on?.program, helper.on?.chosen], ['other', 'other-6']);
});

test('one that cannot be had gives way to the one that answers still, and why is said', async () => {
  const { helper, waits } = await rig();
  const switched = helper.switchTo('other');
  await waits('POST /ask/connect').answer({ code: 2007, says: 'Other Agent is installed, but not signed in: run `other` in a terminal once to sign in.' }, 400);
  assert.equal(helper.title, 'Other Agent', 'till it is known who answers');
  await waits('GET /ask').answer(looked('standin', 'deep'));
  await switched;
  assert.deepEqual([helper.title, helper.coming, helper.on?.chosen], ['Stand-in Agent', null, 'deep']);
  assert.equal(helper.trouble?.says, 'Other Agent is not connected, and Stand-in Agent still answers here. Other Agent is installed, but not signed in: run `other` in a terminal once to sign in.');
});

test('what is said while one is on its way is said once it is there', async () => {
  const { helper, asked, waits } = await rig();
  const switched = helper.switchTo('other');
  const sent = helper.send('What is this?');
  await settled();
  assert.deepEqual(asked.map((one) => one.what), ['POST /ask/connect']);
  await waits('POST /ask/connect').answer(looked('other', 'other-6'));
  await switched;
  await waits('PUT /ask/screen').answer({});
  const said = waits('POST /ask/say');
  assert.equal(said.body, 'What is this?');
  await said.answer({});
  assert.equal(await sent, true);
});
