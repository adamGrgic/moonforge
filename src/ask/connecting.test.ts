import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addLine, CUSTOM, custom, easy, settings, shown, THEN, WAITING } from './connecting.ts';

const door = { url: 'http://127.0.0.1:7710/mcp', secret: 'a1b2', name: 'moonforge', title: 'Moonforge' };

test('the easy way shows the address and the secret first, then the line and the settings that carry them', () => {
  assert.deepEqual(
    easy(door).map((one) => one.title),
    ['Address', 'Secret', 'Add it to Claude Code', 'Or put this in an app’s MCP settings'],
  );
  assert.deepEqual(
    easy(door).slice(0, 2).map((one) => one.text),
    ['http://127.0.0.1:7710/mcp', 'a1b2'],
  );
});

test('the one-line add names the app, its address and the secret as a bearer header', () =>
  assert.equal(addLine(door), 'claude mcp add --transport http moonforge http://127.0.0.1:7710/mcp --header "Authorization: Bearer a1b2"'));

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
