// Moonforge's code names no company and no tool (decision 0001): what one program needs is in its runner (`runners/`), and a
// course may name the makers of what it teaches (decision 0014). Tests are left out, since they name them to hold them out.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const NAMED =
  /\b(claude|codex|kimi|cursor-agent|grok|gemini|copilot|aider|ollama|anthropic|openai|moonshot|xai|google|microsoft|github|mistral|deepseek|qwen|nvidia|amd|intel|cuda|nvcc)\b/i;

const files = (folder: string): string[] =>
  readdirSync(folder, { withFileTypes: true }).flatMap((one) =>
    one.isDirectory() ? files(join(folder, one.name)) : /\.test\.ts$/.test(one.name) ? [] : [join(folder, one.name)],
  );

test('no file of the code under src names an agent program or a company', () => {
  const all = files(here);
  assert.ok(all.some((one) => one.endsWith('connecting.ts')));
  for (const file of all) {
    const at = readFileSync(file, 'utf8').split('\n').findIndex((line) => NAMED.test(line));
    assert.equal(at, -1, `${file.slice(here.length)}:${at + 1} names a program or a company; it belongs in a runner (runners/)`);
  }
});
