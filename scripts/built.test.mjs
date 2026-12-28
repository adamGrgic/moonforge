// A command from one checkout never replaces, changes or stops the Moonforge a person uses, built from another, unless they say so:
// `./moonforge` played in folders of its own. Two folders stand for two checkouts, each with the script, and what a build runs is stood in for, found first in PATH.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../moonforge', import.meta.url));

// Its server: it runs where its folder has a file `running`, and keeps its settings in a file `settings`. Whatever is stood in for says in
// the home's file `asked` that it was run.
const SERVER = `#!/bin/sh
echo "server $*" >>"$HOME/asked"
way=$1 said="$*" data=""
while [ $# -gt 0 ]; do [ "$1" != --data ] || data=$2; shift; done
case $way in
  serve) printf moonforge >"$data/id"; : >"$data/running" ;;
  open) [ -f "$data/running" ] && echo "http://127.0.0.1:1/#link" ;;
  stop) rm -f "$data/running" ;;
  reach | connect) echo "$said" >>"$data/settings" ;;
esac
`;
const CARGO = `#!/bin/sh
echo "cargo $*" >>"$HOME/asked"
mkdir -p target/release
cp "$STANDIN_SERVER" target/release/moonforge-server
echo "# built in $PWD" >>target/release/moonforge-server
`;
// Each of the scripts a build runs, writing only the file it is asked for, which says where it is from.
const NODE = `#!/bin/sh
echo "node $*" >>"$HOME/asked"
case $1 in
  */do.mjs) printf '%s\\0' "$@" >"$HOME/done" ;;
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
    work({ at, env, shared, data: join(shared, 'moonforge'), first: checkout('first tree'), second: checkout('second tree'), checkout, git, run });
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

test('from another checkout build, open, window and see end with 2, name both and the ways on, and change nothing', () =>
  home(({ data, first, second, git, run }) => {
    went(run(first, ['build']));
    const commit = git(first, 'rev-parse', '--short', 'HEAD');
    const had = everything(data);
    // Its server is built too, into a copy, so that what is refused is refused for the folder and not for want of a server.
    went(run(second, ['build'], { MOONFORGE_COPY: 'other' }));
    for (const words of [['build'], ['open'], ['window'], ['see', 'window', 'picture']]) {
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

/** The commands that act on a Moonforge that runs, each as it is typed. */
const ACTING = [
  ['do', 'tree'],
  ['do', 'acts'],
  ['do', '--dry', 'tidy'],
  ['do', 'tidy'],
  ['do'],
  ['reach', 'add', 'my-computer.example.net:8443'],
  ['reach', 'remove', 'my-computer.example.net:8443'],
  ['connect', 'http://127.0.0.1:7700'],
  ['connect', '--off'],
  ['stop'],
];
/** What the stood-in programs were asked so far, a line each. */
const asked = (at) => (existsSync(join(at, 'asked')) ? readFileSync(join(at, 'asked'), 'utf8') : '');
/** The act the last `do` handed on, as its words, and the folder it was for. */
const done = (at) => {
  const [, , data, ...words] = readFileSync(join(at, 'done'), 'utf8').split('\0').slice(0, -1);
  return { data, words };
};

test('from another checkout do, stop, connect, reach add and reach remove end with 2, say the ways on, and ask, start and write nothing', () =>
  home(({ at, data, first, second, git, run }) => {
    went(run(first, ['open']));
    const commit = git(first, 'rev-parse', '--short', 'HEAD');
    const had = everything(data);
    const refused = (when) => {
      const before = asked(at);
      // The server's own parser takes add after other words too, so that is held as well.
      for (const words of [...ACTING, ['reach', '--data', 'elsewhere', 'add', 'my-computer.example.net:8443']]) {
        const ran = run(second, words);
        assert.equal(ran.status, 2, `${when}, ${words}: ${ran.stderr}`);
        assert.equal(ran.stdout, '');
        assert.equal(
          ran.stderr,
          `moonforge: nothing was changed. The Moonforge in ${data} is from another checkout, ${first} (commit ${commit}), and this was asked from ${second}.\n` +
            `In the one you use: '${first}/moonforge' ${words.join(' ')}\n` +
            `In a trial beside it: MOONFORGE_COPY=trial ./moonforge ${words.join(' ')}\n`,
        );
        assert.deepEqual(everything(data), had, `${when}, ${words} changes nothing, and it runs on`);
        assert.equal(asked(at), before, `${when}, ${words} runs nothing`);
      }
    };
    refused('with no server built there');
    assert.ok(!existsSync(join(second, 'server/target')));
    went(run(second, ['build'], { MOONFORGE_COPY: 'other' }));
    refused('with its own server built');
    rmSync(join(data, 'running'));
    had.splice(0, had.length, ...everything(data));
    refused('with nothing running');
  }));

test('from another checkout reach alone and reach list still say the names, and engine and reset answer as they did', () =>
  home(({ data, first, second, run }) => {
    went(run(first, ['open']));
    went(run(second, ['build'], { MOONFORGE_COPY: 'other' }));
    went(run(second, ['reach']));
    went(run(second, ['reach', 'list']));
    assert.equal(readFileSync(join(data, 'settings'), 'utf8'), `reach --data ${data}\nreach --data ${data} list\n`);
    writeFileSync(join(second, 'checked-with.toml'), 'mythwright = "1.0.0"\n');
    assert.match(run(second, ['engine']).stderr, /^moonforge: the Mythwright it carries is not at/);
    assert.match(run(second, ['reset']).stderr, /^moonforge: reset is for a copy alone/);
  }));

/** Each command goes on in a folder, a `do` with its words and `stop` last: nothing is said of another checkout. */
const goesOn = ({ at, run }, tree, data, more = {}) => {
  for (const words of ACTING) {
    const ran = run(tree, words, more);
    went(ran);
    assert.equal(ran.stderr, '', `${words}`);
    if (words[0] === 'do') assert.deepEqual(done(at), { data, words: words.slice(1) });
    else if (words[0] === 'stop') assert.ok(!existsSync(join(data, 'running')));
    else assert.match(readFileSync(join(data, 'settings'), 'utf8'), new RegExp(`^${words[0]} .* ${words.at(-1)}\n$`, 'm'));
  }
};

test('from the checkout the folder was built from each of them goes on, also by a link to it', () =>
  home((it) => {
    const link = join(it.at, 'a link');
    symlinkSync(it.first, link);
    for (const tree of [it.first, link]) {
      went(it.run(it.first, ['open']));
      goesOn(it, tree, it.data);
    }
  }));

test('with MOONFORGE_DATA naming a person’s own folder, or with MOONFORGE_COPY, each of them goes on from another checkout', () =>
  home((it) => {
    went(it.run(it.second, ['open'], { MOONFORGE_COPY: 'trial' }));
    went(it.run(it.first, ['open']));
    const had = everything(it.data);
    goesOn(it, it.second, join(it.shared, 'moonforge-trial'), { MOONFORGE_COPY: 'trial' });
    assert.deepEqual(everything(it.data), had, 'the person’s own is as it was');
    goesOn(it, it.second, it.data, { MOONFORGE_DATA: it.data });
  }));

test('a folder that does not say what it was built from, or whose checkout is gone, holds none of them up', () =>
  home((it) => {
    went(it.run(it.second, ['build'], { MOONFORGE_COPY: 'other' }));
    went(it.run(it.first, ['open']));
    const note = readFileSync(join(it.data, 'built'), 'utf8');
    rmSync(join(it.data, 'built'));
    goesOn(it, it.second, it.data);
    went(it.run(it.first, ['open', '--replace']));
    writeFileSync(join(it.data, 'built'), note);
    renameSync(it.first, `${it.first} moved`);
    goesOn(it, it.second, it.data);
  }));

test('a refusal says what was typed so that it can be typed again, with its spaces, quotes and lines', () =>
  home(({ at, env, shared, data, first, second, run }) => {
    went(run(first, ['open']));
    const words = ['write', `text=it's "two"  words`, '', "'", '$HOME `ls` \\ * ; # !', 'first line\nsecond line\n', '=ls', '~', 'at=a/b-c_d.e:1', 'é'];
    const said = run(second, ['do', ...words]);
    assert.equal(said.status, 2);
    const [, own, trial] = said.stderr.match(/\nIn the one you use: ([^]*)\nIn a trial beside it: ([^]*)\n$/);
    assert.match(own, / at=a\/b-c_d\.e:1 /, 'what needs no quotes has none');
    for (const [line, folder] of [[own, data], [trial, join(shared, 'moonforge-trial')]]) {
      const ran = spawnSync('sh', ['-c', line], { cwd: second, env, encoding: 'utf8' });
      went(ran);
      assert.deepEqual(done(at), { data: folder, words });
    }
  }));

test('a refusal comes before a folder kept under the name it had before is moved, or its server stopped', () =>
  home(({ shared, data, first, second, run }) => {
    went(run(first, ['open']));
    const old = join(shared, 'pluto');
    renameSync(data, old);
    symlinkSync('pluto', data);
    const had = everything(old);
    for (const words of ACTING) {
      const ran = run(second, words);
      assert.equal(ran.status, 2, `${words}: ${ran.stderr}`);
      assert.match(ran.stderr, /^moonforge: nothing was changed\./);
      assert.ok(lstatSync(data).isSymbolicLink() && !lstatSync(old).isSymbolicLink());
      assert.deepEqual(everything(old), had, `${words} changes nothing`);
    }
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

test('a checkout that built with --replace may stop the server that still runs from the one before, as desktop/windows.sh does', () =>
  home(({ data, first, second, run }) => {
    went(run(first, ['open']));
    assert.equal(run(second, ['stop']).status, 2);
    went(run(second, ['build', '--replace']));
    assert.ok(existsSync(join(data, 'running')));
    went(run(second, ['stop']));
    assert.ok(!existsSync(join(data, 'running')));
  }));

test('desktop/windows.sh, which is asked for by name, builds with --replace', () =>
  assert.match(readFileSync(new URL('../desktop/windows.sh', import.meta.url), 'utf8'), /^ *"\$here\/moonforge" build --replace$/m));
