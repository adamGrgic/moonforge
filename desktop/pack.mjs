// pack.mjs <folder>: the app as the desktop window takes it. The window runs a script only from a file of the app's own, so the
// one page with everything in it (`panel.mjs page`) has its scripts put beside it; its styles may stay where they are.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [from, into] = process.argv.slice(2);
if (!from || !into) throw new Error('pack.mjs <page.html> <folder>: the page to pack, and the folder to write.');
rmSync(into, { recursive: true, force: true });
mkdirSync(into, { recursive: true });
let made = 0;
const page = readFileSync(from, 'utf8').replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g, (_, how, words) => {
  const name = `app${made ? made + 1 : ''}.js`;
  made += 1;
  writeFileSync(join(into, name), words.replaceAll('<\\/script', '</script'));
  return `<script${how}${/type=|defer/.test(how) ? '' : ' defer'} src="./${name}"></script>`;
});
if (!made) throw new Error(`${from} has no script in it: build it with \`panel.mjs page\`.`);
writeFileSync(join(into, 'index.html'), page);
