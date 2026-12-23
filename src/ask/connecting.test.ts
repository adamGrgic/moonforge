import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOM, custom, easy, settings, shown, THEN, WAITING } from './connecting.ts';

const door = { url: 'http://127.0.0.1:7710/mcp', secret: 'a1b2', name: 'moonforge', title: 'Moonforge' };
const line = 'app mcp add moonforge http://127.0.0.1:7710/mcp --header "Authorization: Bearer a1b2"';

test('the easy way shows the address and the secret first, then a line for each runner that gives one, then the settings', () => {
  const given = { ...door, lines: [{ title: 'An app', line }] };
  assert.deepEqual(
    easy(given).map((one) => [one.title, one.text]),
    [
      ['Address', 'http://127.0.0.1:7710/mcp'],
      ['Secret', 'a1b2'],
      ['Add it to An app', line],
      ['Or put this in an app’s MCP settings', settings(given)],
    ],
  );
});

test('with no runner that gives a line, the easy way is the address, the secret and the settings alone', () =>
  assert.deepEqual(
    easy(door).map((one) => one.title),
    ['Address', 'Secret', 'Put this in an app’s MCP settings'],
  ));

test('the settings for an app that takes an address are an http server with the header', () =>
  assert.deepEqual(JSON.parse(settings(door)), {
    mcpServers: { moonforge: { type: 'http', url: 'http://127.0.0.1:7710/mcp', headers: { Authorization: 'Bearer a1b2' } } },
  }));

test('it says it waits for the app, for how long the secret works, and what to say to the app', () => {
  assert.equal(WAITING, 'Waiting for the app to connect. The address and secret work until you disconnect.');
  assert.equal(THEN('Moonforge'), 'Then ask it to help you in Moonforge: the server tells it the rest.');
});

test('the custom instructions start folded under their line, and open under it when it is pressed', () => {
  assert.equal(CUSTOM, 'Instructions for a custom MCP setup');
  assert.deepEqual(shown(false), ['easy', 'custom-line']);
  assert.deepEqual(shown(true), ['easy', 'custom-line', 'custom']);
});

test('the custom instructions are the manual way as it was: the command, the settings and the words to say', () =>
  assert.deepEqual(
    custom({ join: 'J', config: 'C', say: 'S' }).map((one) => [one.title, one.text]),
    [
      ['1. Run this once in a terminal', 'J'],
      ['2. Put this in the app’s MCP settings', 'C'],
      ['3. Say this to it', 'S'],
    ],
  ));
