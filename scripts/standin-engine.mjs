#!/usr/bin/env node
// A stand-in for Mythwright's program, for the tests of the Mythwright Moonforge carries (scripts/engine.test.mjs): it says a version,
// serves the few routes the server asks of it on the address it is told, signs its owner in by its folder, and makes a key. Each
// thing it is asked is written as a line of JSON to STANDIN_RECORD, with what it was started with. It reaches nothing else.
//
//   STANDIN_VERSION   the version it says, else the one checked-with.toml names
//   STANDIN_KEY       the one key it takes, as a Mythwright the person runs and granted a key in; else its owner's and those it makes
//   STANDIN_GRANT     what `key` prints, as the person's own mw would
//
// Given a data folder (--data) that another of it serves, it says so and ends, as Mythwright does.

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(dirname(fileURLToPath(import.meta.url)));
const args = process.argv.slice(2);
const flag = (name) => args[args.indexOf(name) + 1];
const record = (what) => process.env.STANDIN_RECORD && appendFileSync(process.env.STANDIN_RECORD, `${JSON.stringify({ pid: process.pid, ...what })}\n`);
const runs = (pid) => {
  try {
    return process.kill(pid, 0);
  } catch {
    return false;
  }
};
const tested = /^\s*mythwright\s*=\s*"([^"]*)"/m.exec(readFileSync(join(HERE, 'checked-with.toml'), 'utf8'))[1];
record({ args, env: Object.fromEntries(Object.entries(process.env).filter(([name]) => /^(MW_|FACTORY_|MYTHWRIGHT_|XDG_CONFIG_HOME$|HOME$)/i.test(name))) });

if (args[0] === 'version') {
  console.log(JSON.stringify({ product: 'Mythwright', program: 'mw', version: process.env.STANDIN_VERSION ?? tested }));
} else if (args[0] === 'login') {
  const at = join(process.env.XDG_CONFIG_HOME, 'mythwright');
  mkdirSync(at, { recursive: true });
  writeFileSync(join(at, 'session.json'), JSON.stringify({ token: 'owner-token' }));
} else if (args[0] === 'key') {
  if (!process.env.STANDIN_GRANT) process.exit(1);
  console.log(process.env.STANDIN_GRANT);
} else if (args[0] === 'serve') {
  const serving = args.includes('--data') && join(flag('--data'), 'serving');
  if (serving && existsSync(serving)) {
    const { pid, port } = JSON.parse(readFileSync(serving, 'utf8'));
    if (runs(pid)) {
      console.log(`Mythwright is already running, at http://127.0.0.1:${port}`);
      process.exit(1);
    }
  }
  const takes = new Set(process.env.STANDIN_KEY ? [process.env.STANDIN_KEY] : ['owner-token']);
  const projects = [];
  let blocks = false;
  const server = createServer((request, answer) => {
    let body = '';
    request.on('data', (more) => (body += more));
    request.on('end', () => {
      const token = (request.headers.authorization ?? '').replace(/^Bearer /, '');
      record({ asked: `${request.method} ${request.url.split('?')[0]}`, token });
      const say = (status, what) => {
        answer.writeHead(status, { 'content-type': 'application/json' });
        answer.end(JSON.stringify(what));
      };
      if (!takes.has(token)) return say(401, { error: 'unauthorized', message: 'That key is not taken here.' });
      const route = `${request.method} ${request.url.split('?')[0]}`;
      if (route === 'GET /api/events') {
        answer.writeHead(200, { 'content-type': 'text/event-stream' });
        return answer.write(': here\n\n');
      }
      if (route === 'POST /api/credentials') {
        takes.add('key-made');
        return say(200, { token: 'key-made' });
      }
      if (route === 'POST /api/system/stop') {
        say(200, {});
        record({ stopped: true });
        return setTimeout(() => process.exit(0), 20);
      }
      if (route === 'GET /api/projects') return say(200, { projects });
      if (route === 'POST /api/projects') return say(200, projects[projects.push({ id: JSON.parse(body).name }) - 1]);
      if (route === 'GET /api/code') return say(200, blocks ? { runners: [{ ready: true, languages: ['python'] }] } : { off: 'Code blocks are not installed.' });
      if (route === 'POST /api/packages') {
        if (token !== 'owner-token') return say(403, { error: 'forbidden', message: 'That takes the owner.' });
        blocks = true;
        return say(200, {});
      }
      return say(200, {});
    });
  });
  const [host, port] = flag('--listen').split(':');
  server.listen(Number(port), host, () => {
    if (serving) {
      mkdirSync(dirname(serving), { recursive: true });
      writeFileSync(serving, JSON.stringify({ pid: process.pid, port: server.address().port }));
    }
    console.log(`Mythwright is running at http://127.0.0.1:${server.address().port}`);
  });
} else {
  process.exit(2);
}
