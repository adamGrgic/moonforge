import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listShows } from '../../../moonglass/src/core/stands.ts';
import { Helper } from './helper.ts';

// The page's server, answered here: what was said in each part, or nothing at all where it is down.
let answers: Record<string, unknown> | null = {};
const asked: string[] = [];
globalThis.fetch = (async (url: string) => {
  asked.push(String(url));
  if (answers === null) throw new Error('down');
  const part = new URL(String(url), 'http://page').searchParams.get('in') ?? '';
  const said = answers[part] ?? { on: null, programs: [], messages: [], room: `ask-${part}` };
  return { ok: true, status: 200, json: async () => said } as Response;
}) as typeof fetch;
// What the page follows is heard of nowhere here.
(globalThis as { EventSource?: unknown }).EventSource = class {
  onmessage: unknown = null;
  addEventListener(): void {}
  close(): void {}
};

const settled = () => new Promise((done) => setTimeout(done, 0));

function helperIn(part: { now: string }): Helper {
  const helper = new Helper({ id: 'moonforge', project: () => part.now, role: '', screen: () => '', listen: () => () => {}, acts: [] });
  helper.arrived({ how: 'in', agent: false } as Parameters<Helper['arrived']>[0]);
  return helper;
}

const shown = (helper: Helper) => listShows(helper.source.messages().length, helper.source.stands?.()).shows;

test('a conversation with nothing said in it yet is shown empty once it is read, and not as read forever', async () => {
  answers = {};
  const part = { now: 'gpu6' };
  const helper = helperIn(part);
  assert.equal(shown(helper), 'reading', 'before it is read it is being read');
  helper.open();
  await settled();
  await settled();
  assert.equal(shown(helper), 'empty');
});

test('another part opened is read again, and then shown empty where nothing was said there', async () => {
  answers = {};
  const part = { now: 'gpu1' };
  const helper = helperIn(part);
  helper.open();
  await settled();
  await settled();
  part.now = 'gpu6';
  helper.entered();
  assert.equal(shown(helper), 'reading');
  await settled();
  await settled();
  assert.equal(shown(helper), 'empty');
});

test('a conversation that could not be read says why, and is not shown as read forever', async () => {
  answers = {};
  const part = { now: 'gpu1' };
  const helper = helperIn(part);
  helper.open();
  await settled();
  await settled();
  answers = null;
  part.now = 'gpu6';
  helper.entered();
  await settled();
  await settled();
  assert.equal(shown(helper), 'failed');
  answers = {};
});
