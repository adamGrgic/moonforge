#!/usr/bin/env node
// A stand-in for Mythwright's program, for the tests of the Mythwright Moonforge carries (scripts/engine.test.mjs): it says a version,
// serves the few routes the server asks of it on the address it is told, signs its owner in by its folder, and makes a key. Each
// thing it is asked is written as a line of JSON to STANDIN_RECORD, with what it was started with. It reaches nothing else.
//
//   STANDIN_VERSION   the version it says, else the one checked-with.toml names
//   STANDIN_KEY       the one key it takes, as a Mythwright the person runs and granted a key in; else its owner's and those it makes
//   STANDIN_GRANT     what `key` prints, as the person's own mw would
//   STANDIN_AGENT     a stand-in agent program, `standin`, that may be connected to Ask, and says it offers two models; with
//                     STANDIN_REPORTED, the model it says it ran on where none was chosen for it; with STANDIN_MODELS_LATE, its
//                     list of models is empty the first time it is read. No program is ever run.
//   STANDIN_OTHER     a second one beside it, `other`, that offers two models of its own and has no entry for a default
//   STANDIN_TAKES     how long a program takes to say its models as it is started and asked, in milliseconds: a number for each, or
//                     JSON by the program's name
//   STANDIN_OUT       the name of one that does not start signed in
//   STANDIN_REFUSES   the name of one the agent's slot cannot be given
//   STANDIN_RAN       JSON by the program's name: each thing said is answered at once, by a program that says it ran on that model
//   STANDIN_SLOT      JSON of the slot as it was left, with `reported`, what a program last said it ran on
//   STANDIN_OWN       an agent of the person's own that has joined, by the program it said it is; one may be invited, too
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
  /** The stand-in agent's slot, as Mythwright keeps one (STANDIN_AGENT). What a program last said it ran on is kept by the slot's name,
   *  whichever program it is given after, and changes only as a program says another. */
  const { reported: left, ...slot } = JSON.parse(process.env.STANDIN_SLOT ?? '{}');
  const agent = { name: 'guide', adapter: 'standin', active: false, model: null, created: 1, updated: 1, ...slot };
  let reported = left ?? process.env.STANDIN_REPORTED ?? null;
  const [ran, takesFor] = [JSON.parse(process.env.STANDIN_RAN ?? 'null'), JSON.parse(process.env.STANDIN_TAKES ?? '0')];
  const own = process.env.STANDIN_OWN === undefined ? [] : [{ name: 'my-agent', active: true, adapter: '', program: process.env.STANDIN_OWN, external: { joined: true } }];
  const messages = [];
  let late = 0;
  const channels = [];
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
      if (process.env.STANDIN_AGENT) {
        const MODELS = {
          standin: [{ id: 'default', label: 'Default', note: 'Use the usual model (currently Deep 5.5) · Best for most work', default: true }, { id: 'swift', label: 'Swift', note: 'Swift 4.5 · Quick' }, { id: 'deep', label: 'Deep', note: 'Deep 5.5 · For the hardest work' }],
          ...(process.env.STANDIN_OTHER && { other: [{ id: 'other-6-mini', label: 'Other 6 mini', note: 'Quick' }, { id: 'other-6', label: 'Other 6', note: 'For most work', default: true }] }),
        };
        const named = () => (agent.model ? (MODELS[agent.adapter]?.find((one) => one.id === agent.model)?.label ?? agent.model) : (reported ?? MODELS[agent.adapter]?.find((one) => one.default && one.id !== 'default')?.label ?? null));
        const slotted = () => ({ ...agent, model_name: named(), model_reported: reported });
        if (route === 'GET /api/agents') return say(200, { agents: [...(agent.updated > 1 || agent.active ? [slotted()] : []), ...own], providers: [] });
        if (route === 'POST /api/agent/invite') return say(200, { invitation: 'inv_abc' });
        if (route === 'POST /api/agents') {
          const said = JSON.parse(body || '{}');
          record({ slot: said });
          if (said.adapter && said.adapter === process.env.STANDIN_REFUSES) return say(400, { error: { kind: 'invalid', message: 'That program cannot be held to it.' } });
          // As Mythwright keeps a slot: what is not said, or said null, is kept as it was; a model said "" is cleared.
          for (const [key, value] of Object.entries(said)) if (value !== null) agent[key] = value;
          if (said.model === '') agent.model = null;
          [agent.active, agent.updated] = [true, Date.now()];
          return say(200, slotted());
        }
        if (route === 'DELETE /api/agents/guide') return (agent.active = false), say(200, {});
        const asked = /^(GET|POST) \/api\/providers\/(\w+)\/models$/.exec(route);
        if (asked && MODELS[asked[2]]) {
          const [, how, name] = asked;
          if (how === 'POST' && process.env.STANDIN_OUT === name) return say(503, { error: 'unavailable', message: 'It did not start.' });
          // With STANDIN_MODELS_LATE its list is empty the first time it is read, as a program not yet asked has none to give.
          const models = process.env.STANDIN_MODELS_LATE && (late += 1) === 1 ? [] : MODELS[name];
          // Read, it answers from memory; asked again, the program is started, which takes its time.
          return setTimeout(() => say(200, { models }), how === 'POST' ? (typeof takesFor === 'number' ? takesFor : (takesFor[name] ?? 0)) : 0);
        }
        if (route === 'GET /api/packages') return say(200, { packages: Object.keys(MODELS).map((name) => ({ name, title: name === 'standin' ? 'Stand-in Agent' : 'Other Agent', program: name, agent: true, available: true, models: 'asked' })), offered: [] });
        if (route === 'GET /api/channels') return say(200, { channels });
        if (route === 'POST /api/channels') {
          const said = JSON.parse(body || '{}');
          return say(200, channels[channels.push({ id: `c${channels.length + 1}`, name: said.name }) - 1]);
        }
        if (/^POST \/api\/channels\/\w+\/messages$/.test(route)) {
          const said = { id: `m${messages.length + 1}`, author: 'user:me', author_name: 'me', body: JSON.parse(body || '{}').body, model: null, attachments: [], created: Date.now() };
          messages.push(said);
          if (ran && agent.active) {
            reported = ran[agent.adapter] ?? reported;
            messages.push({ ...said, id: `m${messages.length + 1}`, author: 'agent:guide', author_name: 'guide', body: `Said by ${agent.adapter}.`, model: ran[agent.adapter] ?? named(), created: Date.now() });
          }
          return say(200, said);
        }
        if (request.url.startsWith('/api/channels/') && request.method === 'GET') return say(200, { messages });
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
