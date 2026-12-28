// A build from one checkout never replaces the Moonforge a person uses, built from another, unless they say so: `./moonforge` played in
// folders of its own. Two folders stand for two checkouts, each with the script, and what a build runs is stood in for, found first in PATH.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../moonforge', import.meta.url));

// Its server: it runs where its folder has a file `running`.
const SERVER = `#!/bin/sh
way=$1 data=""
while [ $# -gt 0 ]; do [ "$1" != --data ] || data=$2; shift; done
case $way in
  serve) printf moonforge >"$data/id"; : >"$data/running" ;;
  open) [ -f "$data/running" ] && echo "http://127.0.0.1:1/#link" ;;
  stop) rm -f "$data/running" ;;
esac
`;
const CARGO = `#!/bin/sh
mkdir -p target/release
cp "$STANDIN_SERVER" target/release/moonforge-server
echo "# built in $PWD" >>target/release/moonforge-server
`;
// Each of the scripts a build runs, writing only the file it is asked for, which says where it is from.
const NODE = `#!/bin/sh
case $1 in
  */panel.mjs) mkdir -p "$(dirname "$5")"; echo "a page of $3" >"$5" ;;
  */pack.mjs) mkdir -p "$3"; cp "$2" "$3/index.html" ;;
  */scripts/runner.mjs) echo "a runner of $1" >"$2" ;;
  */courses.mjs) [ ! -e "$(dirname "$1")/fails" ] || exit 1; echo "courses of $4" >"$3" ;;
esac
`;

/** A home, two checkouts in it, `first tree` and `second tree`, and how `./moonforge` is run from one of them. */
const home = (work) => {
  const at = realpathSync(mkdtempSync(join(tmpdir(), 'built-')));
  try {
    const bin = join(at, 'bin');
    mkdirSync(bin);
    writeFileSync(join(at, 'server.sh'), SERVER, { mode: 0o755 });
    writeFileSync(join(bin, 'cargo'), CARGO, { mode: 0o755 });
    writeFileSync(join(bin, 'node'), NODE, { mode: 0o755 });
    // Nothing of Windows is found, so no window is opened by a test, wherever it is run.
    const path = [bin, ...(process.env.PATH ?? '').split(':').filter((one) => !one.startsWith('/mnt/'))].join(':');
    const shared = join(at, 'its share');
    mkdirSync(shared);
    const env = { PATH: path, HOME: at, XDG_DATA_HOME: shared, STANDIN_SERVER: join(at, 'server.sh') };
    const git = (tree, ...words) => {
      const ran = spawnSync('git', ['-C', tree, '-c', 'user.name=Somebody', '-c', 'user.email=somebody@example.com', ...words], { env, encoding: 'utf8' });
      assert.equal(ran.status, 0, ran.stderr);
      return ran.stdout.trim();
    };
    const checkout = (name, { repository = true } = {}) => {
      const tree = join(at, name);
      for (const folder of ['scripts', 'server', 'packs', 'runners', 'src/engine', 'src/ask']) mkdirSync(join(tree, folder), { recursive: true });
      copyFileSync(SCRIPT, join(tree, 'moonforge'));
      writeFileSync(join(tree, 'packs/one.json'), JSON.stringify(name));
      writeFileSync(join(tree, 'runners/one.json'), JSON.stringify(name));
      writeFileSync(join(tree, 'src/engine/build.sh'), '#!/bin/sh\n', { mode: 0o755 });
      writeFileSync(join(tree, 'src/ask/newsworker.js'), '// the news of every window\n');
      writeFileSync(join(tree, '.gitignore'), 'dist/\ntarget/\n');
      if (repository) {
        git(tree, 'init', '--quiet');
        git(tree, 'add', '.');
        git(tree, 'commit', '--quiet', '-m', name);
      }
      return tree;
    };
    const run = (tree, words, more = {}) => spawnSync('sh', [join(tree, 'moonforge'), ...words], { env: { ...env, ...more }, encoding: 'utf8' });
    work({ at, shared, data: join(shared, 'moonforge'), first: checkout('first tree'), second: checkout('second tree'), checkout, git, run });
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
};

/** Every file of a folder, with its bytes and when it was written. */
const everything = (folder) =>
  readdirSync(folder, { recursive: true }).map(String).sort().map((name) => {
    const file = join(folder, name);
    return [name, statSync(file).mtimeMs, lstatSync(file).isFile() ? readFileSync(file, 'utf8') : ''];
  });
const page = (data) => readFileSync(join(data, 'app/index.html'), 'utf8');
const built = (data) => Object.fromEntries(readFileSync(join(data, 'built'), 'utf8').trim().split('\n').map((line) => line.split(/ = (.*)/s).slice(0, 2)));
const went = (ran) => assert.equal(ran.status, 0, ran.stderr);

test('a build says which checkout the folder is from, its commit and when, and one line of it on stderr', () =>
  home(({ data, first, git, run }) => {
    const ran = run(first, ['build']);
    went(ran);
    const commit = git(first, 'rev-parse', '--short', 'HEAD');
    assert.equal(ran.stdout, '');
    assert.equal(ran.stderr, `moonforge: built into ${data}, from commit ${commit}.\n`);
    const { when, ...said } = built(data);
    assert.deepEqual(said, { checkout: first, commit });
    assert.match(when, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/);
    assert.equal(git(first, 'status', '--porcelain'), '', 'nothing of it is in the repository');
    writeFileSync(join(first, 'packs/one.json'), '"changed"');
    went(run(first, ['build']));
    assert.equal(built(data).commit, `${commit}, with changes since`);
  }));

test('one checkout, built again at a newer commit, is asked nothing, and open prints its link alone on stdout', () =>
  home(({ data, first, git, run }) => {
    went(run(first, ['build']));
    writeFileSync(join(first, 'packs/one.json'), '"newer"');
    git(first, 'commit', '--quiet', '-a', '-m', 'newer');
    const ran = run(first, ['open']);
    went(ran);
    assert.equal(ran.stdout, 'http://127.0.0.1:1/#link\n');
    assert.equal(ran.stderr, `moonforge: built into ${data}, from commit ${git(first, 'rev-parse', '--short', 'HEAD')}.\n`);
    assert.equal(readFileSync(join(data, 'app/packs/one.json'), 'utf8'), '"newer"');
  }));

test('from another checkout build, open, window, see and do end with 2, name both and the ways on, and change nothing', () =>
  home(({ data, first, second, git, run }) => {
    went(run(first, ['build']));
    const commit = git(first, 'rev-parse', '--short', 'HEAD');
    const had = everything(data);
    // Its server is built too, into a copy, so that what is refused is refused for the folder and not for want of a server.
    went(run(second, ['build'], { MOONFORGE_COPY: 'other' }));
    for (const words of [['build'], ['open'], ['window'], ['see', 'window', 'picture'], ['do', 'tree']]) {
      const ran = run(second, words);
      assert.equal(ran.status, 2, `${words}: ${ran.stderr}`);
      assert.equal(ran.stdout, '');
      for (const said of [data, `${first} (commit ${commit})`, second, 'MOONFORGE_COPY=trial ./moonforge open', './moonforge build --replace', './moonforge open --replace']) {
        assert.ok(ran.stderr.includes(said), `${words} says ${said}: ${ran.stderr}`);
      }
      assert.deepEqual(everything(data), had, `${words} changes nothing`);
    }
  }));

test('a server that runs goes on through a refusal, and a window on it is let through, since nothing is replaced', () =>
  home(({ data, first, second, run }) => {
    went(run(first, ['open']));
    went(run(second, ['build'], { MOONFORGE_COPY: 'other' }));
    const had = everything(data);
    assert.equal(run(second, ['open']).status, 2);
    assert.ok(existsSync(join(data, 'running')));
    const shown = run(second, ['window']);
    assert.match(shown.stderr, /^moonforge: there is no Windows here/, 'it came as far as the window');
    assert.deepEqual(everything(data), had);
    // One kept under the id it had before would be stopped and replaced: that is refused before it is stopped.
    writeFileSync(join(data, 'id'), 'pluto');
    assert.equal(run(second, ['window']).status, 2);
    assert.ok(existsSync(join(data, 'running')));
  }));

test('with --replace it is built, and the checkout it was from is then the one refused', () =>
  home(({ data, first, second, run }) => {
    went(run(first, ['build']));
    went(run(second, ['build', '--replace']));
    assert.equal(built(data).checkout, second);
    assert.match(page(data), /second tree/);
    assert.equal(run(first, ['build']).status, 2);
    went(run(second, ['build']));
    const back = run(first, ['open', '--replace']);
    went(back);
    assert.equal(back.stdout, 'http://127.0.0.1:1/#link\n');
    assert.match(page(data), /first tree/);
    assert.equal(run(second, ['build']).status, 2);
    const wrong = run(second, ['build', '--replaces']);
    assert.equal(wrong.status, 2);
    assert.match(wrong.stderr, /build takes --replace, not --replaces/);
  }));

test('a checkout that is gone from the disk holds nothing up, also where a folder of what it built is left', () =>
  home(({ data, first, second, run }) => {
    went(run(first, ['build']));
    renameSync(first, `${first} moved`);
    went(run(second, ['build']));
    assert.equal(built(data).checkout, second);
    rmSync(second, { recursive: true });
    mkdirSync(join(second, 'dist'), { recursive: true });
    went(run(`${first} moved`, ['build']));
    assert.equal(built(data).checkout, `${first} moved`);
  }));

test('the same checkout reached by a link is the same', () =>
  home(({ at, data, first, second, run }) => {
    const link = join(at, 'a link');
    symlinkSync(first, link);
    went(run(link, ['build']));
    assert.equal(built(data).checkout, first, 'it is noted where it really is');
    went(run(first, ['build']));
    went(run(link, ['open']));
    assert.equal(run(second, ['build']).status, 2);
  }));

test('a folder that says nothing yet, with an app in it, is built into and noted, and so it is by a start alone', () =>
  home(({ data, first, second, run }) => {
    went(run(first, ['build']));
    rmSync(join(data, 'built'));
    went(run(second, ['build']));
    assert.equal(built(data).checkout, second);
    rmSync(join(data, 'built'));
    assert.match(run(second, ['window']).stderr, /^moonforge: there is no Windows here/);
    const { when, ...said } = built(data);
    assert.ok(when);
    assert.deepEqual(said, { checkout: second }, 'which commit the page there was built from is not known, so none is said');
    assert.equal(run(first, ['build']).status, 2);
  }));

test('with MOONFORGE_DATA or MOONFORGE_COPY nothing is asked or said, also where the folder was copied from a person’s own', () =>
  home(({ shared, data, first, second, run }) => {
    went(run(first, ['build']));
    const had = everything(data);
    for (const [folder, more] of [['moonforge-trial', { MOONFORGE_COPY: 'trial' }], ['named', { MOONFORGE_DATA: join(shared, 'named') }]]) {
      cpSync(data, join(shared, folder), { recursive: true });
      for (const words of [['build'], ['open']]) {
        const ran = run(second, words, more);
        went(ran);
        assert.equal(ran.stderr, '');
      }
      assert.match(page(join(shared, folder)), /second tree/);
      assert.equal(built(join(shared, folder)).checkout, second);
    }
    assert.deepEqual(everything(data), had, 'the person’s own is as it was');
  }));

test('a build that fails half way does not note that it was built', () =>
  home(({ data, first, second, run }) => {
    writeFileSync(join(first, 'scripts/fails'), '');
    assert.notEqual(run(first, ['build']).status, 0);
    assert.ok(existsSync(join(data, 'app/index.html')), 'it came half way');
    assert.ok(!existsSync(join(data, 'built')));
    rmSync(join(first, 'scripts/fails'));
    went(run(first, ['build']));
    const had = readFileSync(join(data, 'built'), 'utf8');
    writeFileSync(join(second, 'scripts/fails'), '');
    const ran = run(second, ['open', '--replace']);
    assert.notEqual(ran.status, 0);
    assert.doesNotMatch(ran.stderr, /built into/);
    assert.equal(readFileSync(join(data, 'built'), 'utf8'), had);
  }));

test('a checkout with no git has no commit, and that is no fault, also inside a repository of something else', () =>
  home(({ at, data, checkout, second, git, run }) => {
    git(at, 'init', '--quiet');
    git(at, 'commit', '--quiet', '--allow-empty', '-m', 'something else');
    const plain = checkout('no git', { repository: false });
    const ran = run(plain, ['build']);
    went(ran);
    assert.equal(ran.stderr, `moonforge: built into ${data}.\n`);
    assert.equal(built(data).commit, undefined);
    const refused = run(second, ['build']);
    assert.equal(refused.status, 2);
    assert.ok(refused.stderr.includes(`another checkout, ${plain}, and`), refused.stderr);
  }));

test('desktop/windows.sh, which is asked for by name, builds with --replace', () =>
  assert.match(readFileSync(new URL('../desktop/windows.sh', import.meta.url), 'utf8'), /^ *"\$here\/moonforge" build --replace$/m));
