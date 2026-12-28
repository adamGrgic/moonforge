// node scripts/runner.mjs <file>   writes runner.html, the frame a program runs in inside the page: one page with one script, and the policy
// that allows that script alone, by the hash of its text.
//
// The script is src/runner/frame.js, with the texts of its two workers in it: src/runner/worker.js, which runs JavaScript, and
// src/runner/starting.js, which takes in a runner the build brought. Ahead of the frame's and of the first stands `gathering`, the one rule for
// what a program prints, taken from runners/python/python.mjs as it stands there. It is put in here and not imported in src/, since the app's
// own code names no runner (docs/decisions/0001).
//
// The policy is the design's (docs/one-download.md, "The frame's policy"). The server sends the whole of it with this one file
// (server/src/page.rs), and takes the hash from the file. In the file stands what a file may say: `sandbox` and `frame-ancestors` count only
// where a server sends them, so without one the frame's own `sandbox` attribute does the first.

import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gathering, MOST_PRINTED } from '../runners/python/python.mjs';

const read = (name) => readFileSync(new URL(`../src/runner/${name}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
/** What stands ahead of both: the rule, and the number it is written with. */
const RULE = `const MOST_PRINTED = ${MOST_PRINTED};\n${gathering.toString()}`;
/** All of it in a function of its own, so that a program finds none of its names. */
const alone = (...parts) => `(() => {\n${parts.join('\n')}\n})();\n`;

/** The text of the frame's own worker. */
export const workerText = () => alone(RULE, read('worker.js'));
/** The text of the worker that takes in what starts a runner. */
export const startingText = () => alone(read('starting.js'));
const quoted = (text) => JSON.stringify(text).replaceAll('<', '\\u003c');
/** The text of the frame's one script. No `<` of a worker's text is left in it, so nothing in it can end the script's tag. */
export function frameText() {
  const text = alone(RULE, `const WORKER = ${quoted(workerText())};\nconst STARTING = ${quoted(startingText())};`, read('frame.js'));
  if (/<\/script|<!--/i.test(text)) throw new Error('src/runner/frame.js has </script or <!-- in it, which would end the script it is put in: write it another way.');
  return text;
}
export const hashOf = (script) => `sha256-${createHash('sha256').update(script, 'utf8').digest('base64')}`;
/** The policy as it stands in the file. */
export const policyFor = (hash) => `default-src 'none'; script-src '${hash}' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'`;

export function runnerPage() {
  const script = frameText();
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="content-security-policy" content="${policyFor(hashOf(script))}">
<title>Where a program runs</title>
</head>
<body>
<script>${script}</script>
</body>
</html>
`;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const into = process.argv[2];
  if (!into) {
    console.error('runner.mjs needs the file to write: node scripts/runner.mjs dist/runner.html');
    process.exit(2);
  }
  mkdirSync(dirname(resolve(into)), { recursive: true });
  writeFileSync(into, runnerPage());
}
