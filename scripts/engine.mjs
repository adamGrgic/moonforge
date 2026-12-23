// The Mythwright Moonforge carries (decision 0023): a copy of its own, beside its server, that runs its programs and its agent.
//
//   node scripts/engine.mjs carry FROM INTO   carries Mythwright from FROM into INTO, where it is not carried there already
//
// FROM is Mythwright's package for this system (made with `cargo xtask package --no-window`, unpacked) or the copy a Mythwright
// installed on this machine keeps: its program, never a factory that runs, its data or its settings. What is carried is the program,
// named moonforge-engine so that it is listed under Moonforge's name, the packages that come with it (`extensions/`, among them the
// one that runs code behind the wall), the line that says its revision, and its licences and notices where FROM has them. Its pages
// of how to install and start Mythwright, its client and its window are left: nothing of them is used here.
//
// The version carried is the one checked-with.toml says Moonforge was tested with. A FROM of another version is carried only where
// INTO holds none of that version, and that it differs is said. Nothing is fetched, and nothing outside INTO is written.

import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(dirname(fileURLToPath(import.meta.url)));
const EXE = process.platform === 'win32' ? '.exe' : '';
/** The name it is carried under: what a list of processes shows. */
export const PROGRAM = `moonforge-engine${EXE}`;
/** What says what was carried, and from which program: read by `./moonforge` to see whether the copy beside the server is this one. */
export const STAMP = 'carried.toml';
/** What of FROM comes along beside the program. */
const BESIDE = ['extensions', 'installed', 'LICENSE-MIT', 'LICENSE-APACHE', 'THIRD-PARTY-NOTICES.md'];

/** The version Moonforge was tested with, as checked-with.toml says it. */
export function tested(file = join(HERE, 'checked-with.toml')) {
  return /^\s*mythwright\s*=\s*"([^"]*)"/m.exec(readFileSync(file, 'utf8'))?.[1] ?? '';
}

/** Mythwright's program in a folder: `mw` in its package, `factory` in an installed copy; none where it has neither. */
export function programIn(folder) {
  return ['mw', 'factory'].map((one) => join(folder, `${one}${EXE}`)).find((one) => existsSync(one) && statSync(one).isFile()) ?? null;
}

/** The version a Mythwright program says it is (`version --json`, which starts nothing), with no variable of another Mythwright's. */
export function versionOf(program) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(MW|FACTORY|MYTHWRIGHT)_/i.test(name)));
  const said = spawnSync(program, ['version', '--json'], { encoding: 'utf8', env, timeout: 30_000, stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    const version = JSON.parse(said.stdout).version;
    return typeof version === 'string' && version ? version : null;
  } catch {
    return null;
  }
}

/** What was carried into a folder, as its stamp says: its version and what it came from. */
export function carriedIn(folder) {
  const file = join(folder, STAMP);
  if (!existsSync(file)) return null;
  const text = readFileSync(file, 'utf8');
  const field = (name) => new RegExp(`^${name}\\s*=\\s*"([^"]*)"`, 'm').exec(text)?.[1] ?? '';
  return { version: field('version'), stamp: field('stamp') };
}

/** What tells one program from another of the same version: the revision it says beside it, its size and when it was made. */
function stampOf(program, version) {
  const note = join(dirname(program), 'installed');
  const revision = existsSync(note) ? readFileSync(note, 'utf8').split('\n')[0].trim() : '';
  const { size, mtimeMs } = statSync(program);
  return [version, revision, size, Math.round(mtimeMs)].join(' ');
}

/** The program, made smaller where the system's `strip` is there (what it takes out is only for debuggers); else as it is. */
function put(program, to) {
  const stripped = spawnSync('strip', ['-o', to, program], { stdio: 'ignore' });
  if (stripped.status !== 0) {
    rmSync(to, { force: true });
    copyFileSync(program, to);
  }
  chmodSync(to, 0o755);
}

/**
 * Carries Mythwright from `from` into `into`, as the module's head says. What was done (`carried`, `same`, `kept`, `none`) and the
 * sentence to say, which is empty where there is nothing to say.
 */
export function carry(from, into, testedWith = tested()) {
  const had = carriedIn(into);
  const program = programIn(from);
  if (!program) {
    const says = had
      ? `there is no Mythwright at ${from} to carry, so it keeps the one it carries, ${had.version}.`
      : `there is no Mythwright at ${from} to carry, so programs and the agent will say error 2001. Give Mythwright's package with MOONFORGE_ENGINE_FROM (cargo xtask package --no-window makes it), or build where Mythwright is installed.`;
    return { done: 'none', says };
  }
  const version = versionOf(program);
  if (!version) return { done: 'none', says: `${program} does not say its version, so it is not Mythwright, and is not carried.` };
  if (version !== testedWith && had?.version === testedWith) {
    return { done: 'kept', says: `it keeps the Mythwright it carries, ${testedWith}, which it was tested with (checked-with.toml); ${from} is ${version}. Once the checks pass with ${version}, set it there.` };
  }
  const stamp = stampOf(program, version);
  const differs = version === testedWith ? '' : `it carries Mythwright ${version}, and was tested with ${testedWith} (checked-with.toml): it runs all the same. Once the checks pass with ${version}, set it there.`;
  if (had?.stamp === stamp && existsSync(join(into, PROGRAM))) return { done: 'same', says: differs };
  // Made beside it and put in its place at once, so that what was carried before is whole until this one is.
  const next = `${into}.next`;
  rmSync(next, { recursive: true, force: true });
  mkdirSync(next, { recursive: true });
  put(program, join(next, PROGRAM));
  for (const one of BESIDE) {
    if (existsSync(join(from, one))) cpSync(join(from, one), join(next, one), { recursive: true });
  }
  writeFileSync(join(next, STAMP), `# What ./moonforge build carried: Mythwright, from its program, and which one it was.\nversion = "${version}"\nstamp = "${stamp}"\n`);
  const old = `${into}.old`;
  rmSync(old, { recursive: true, force: true });
  if (existsSync(into)) renameSync(into, old);
  renameSync(next, into);
  rmSync(old, { recursive: true, force: true });
  return { done: 'carried', says: differs || `it carries Mythwright ${version}, the version it was tested with.` };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [what, from, into] = process.argv.slice(2);
  if (what !== 'carry' || !from || !into) {
    console.error('engine.mjs carry FROM INTO: Mythwright from its package or an installed copy (FROM), carried into INTO.');
    process.exit(2);
  }
  const { done, says } = carry(from, into);
  // Said where something changed or is worth knowing; nothing where it was carried already and is the one tested.
  if (says && (done !== 'same' || says.includes('tested with'))) console.error(`moonforge: ${says}`);
}
