// do.mjs --data DIR [--dry] ACT [key=value …]   what `./moonforge do` runs once the app's server is up: an act of the agent's on what is
//                                               kept, over the server's own routes (docs/decisions/0021)
//
// It proves itself with the folder's secret, as `moonforge-server open` and `stop` do, reads what is kept and the courses that ship,
// does the act with the page's own modules (src/doing.ts), and writes back only what changed, a name at a time: an open page hears each.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { doIn } from '../src/doing.ts';
import { packsOf, standsOf } from '../src/course/packs.ts';
import { isProgress } from '../src/progress.ts';
import { revisionOf } from '../src/revision.ts';
import { isText, putProgress } from '../src/shared.ts';

/** Who wrote it, as an open page is told: not itself, so it takes the change up. */
const BY = 'command line';

const fail = (says) => {
  console.error(`moonforge: ${says}`);
  process.exit(1);
};

const all = process.argv.slice(2);
const at = all.indexOf('--data');
if (at < 0 || !all[at + 1]) fail('say where its data is: do.mjs --data DIR ACT [key=value …].');
const data = all[at + 1];
const words = all.filter((_, n) => n !== at && n !== at + 1);
const dry = words.includes('--dry');
const [act, ...given] = words.filter((one) => one !== '--dry');
if (!act) fail('say which act: ./moonforge do acts lists them, and ./moonforge do tree says every id.');

const read = (name) => {
  try {
    return readFileSync(join(data, name), 'utf8').trim();
  } catch {
    return fail(`its server is not running from ${data}: ./moonforge open starts it.`);
  }
};
const [port, secret] = [read('port'), read('secret')];
const ask = async (method, path, body, heads = {}) => {
  const answer = await fetch(`http://127.0.0.1:${port}${path}`, { method, headers: { 'x-secret': secret, 'x-page': BY, ...heads }, body }).catch(() => null);
  if (!answer) fail(`its server does not answer at 127.0.0.1:${port}: ./moonforge open starts it again.`);
  const said = await answer.json().catch(() => null);
  if (!answer.ok) fail(said?.says ?? `it was refused (${answer.status}).`);
  return said;
};

const kept = await ask('GET', '/api/kept');
// The courses as the page reads them, so that what ships is the same here: the languages first, since a lesson in one nobody knows is
// left out.
const index = await fetch(`http://127.0.0.1:${port}/courses/index.json`).then((one) => (one.ok ? one.json() : {}), () => ({})).catch(() => ({}));
standsOf(index.stands);
const came = await doIn(kept, packsOf(index.courses), Array.isArray(index.courses), act, given, dry);
if (came.refused) fail(came.said.join('\n'));
// The text of a file or a lesson says which text it was made from, so that what somebody wrote meanwhile is not lost. The texts go
// first, since what is kept of them all, the tree, may name one. The lessons done and the files that were right are put together with
// what a window wrote meanwhile, and are never refused.
const put = async (name, text, was) => {
  const said = await ask('PUT', `/api/kept/${name}`, text, { 'x-from': was === null ? 'none' : revisionOf(was) });
  return said.written === false ? said.there : null;
};
for (const [name, text] of [...came.writes].sort(([one], [other]) => Number(isText(other)) - Number(isText(one)))) {
  const was = kept[name] ?? null;
  if (isProgress(name)) await putProgress(put, name, text, was);
  else if (!isText(name)) await ask('PUT', `/api/kept/${name}`, text);
  else if ((await put(name, text, was)) !== null) fail(`${name.replace(/^.*\.code\./, '')} was changed while this was done, so it was not written. Do it again, from what it says now.`);
}
console.log(came.said.join('\n'));
