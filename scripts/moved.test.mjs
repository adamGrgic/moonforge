// What `./moonforge` does first, played in folders of its own: what was kept under the id it had before, pluto, is moved to moonforge
// (decision 0019), from each layout a person may have, and nothing they made is lost or kept twice.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../moonforge', import.meta.url));

/** A home of its own, its data folder in it, and what `./moonforge` says as it starts, with nothing asked of it. */
const home = (work) => {
  const at = mkdtempSync(join(tmpdir(), 'moved-'));
  const shared = join(at, 'share');
  mkdirSync(shared);
  try {
    work(shared, (more = {}) => spawnSync('sh', [SCRIPT], { env: { PATH: process.env.PATH, HOME: at, XDG_DATA_HOME: shared, ...more }, encoding: 'utf8' }));
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
};

/** A data folder as a person has it: a kept file, a project of theirs, its Mythwright's, and its server, running where `running` is. */
const made = (folder, running = false) => {
  mkdirSync(join(folder, 'kept'), { recursive: true });
  mkdirSync(join(folder, 'engine', 'data'), { recursive: true });
  writeFileSync(join(folder, 'kept', 'pluto.code.loop'), 'li t0, 7');
  writeFileSync(join(folder, 'kept', 'pluto.workspaces'), '{"at":"mine","all":[{"id":"mine","name":"Mine","projects":[{"id":"a","name":"Sorting"}],"last":"a"}]}');
  writeFileSync(join(folder, 'engine', 'data', 'factory.db'), 'its Mythwright');
  writeFileSync(join(folder, 'server'), '#!/bin/sh\ncase $1 in open) [ -f "$3/running" ] ;; stop) rm -f "$3/running"; echo stopped >>"$3/stops" ;; esac\n', { mode: 0o755 });
  if (running) writeFileSync(join(folder, 'running'), '');
};

const everything = (folder) => readdirSync(folder, { recursive: true }).map(String).sort();

test('the layout its rename to pluto left, a folder pluto and a link moonforge to it, is a folder moonforge and a link pluto', () =>
  home((shared, start) => {
    const [pluto, moonforge] = [join(shared, 'pluto'), join(shared, 'moonforge')];
    made(pluto, true);
    symlinkSync('pluto', moonforge);
    const had = everything(pluto);
    const ran = start();
    assert.equal(ran.status, 2, 'it says how it is used, having been asked nothing');
    assert.match(ran.stderr, /what was made is moved from .*\/pluto to .*\/moonforge/);
    assert.ok(lstatSync(moonforge).isDirectory() && !lstatSync(moonforge).isSymbolicLink(), 'moonforge is a folder of its own');
    assert.ok(lstatSync(pluto).isSymbolicLink(), 'pluto is a link');
    assert.equal(readlinkSync(pluto), 'moonforge');
    assert.equal(realpathSync(pluto), realpathSync(moonforge), 'which leads to the very folder, so whole paths kept to it still lead there');
    assert.deepEqual(everything(moonforge), [...had.filter((one) => one !== 'running'), 'stops'].sort(), 'all of it, once');
    assert.equal(readFileSync(join(moonforge, 'stops'), 'utf8'), 'stopped\n', 'the server that ran from it was stopped first');
    assert.equal(readFileSync(join(moonforge, 'kept', 'pluto.code.loop'), 'utf8'), 'li t0, 7');
    assert.equal(readFileSync(join(moonforge, 'engine', 'data', 'factory.db'), 'utf8'), 'its Mythwright');
    assert.deepEqual(readdirSync(shared).sort(), ['moonforge', 'pluto']);
    const again = start();
    assert.doesNotMatch(again.stderr, /moved|both/, 'started again, there is nothing more to do');
    assert.ok(lstatSync(pluto).isSymbolicLink() && !lstatSync(moonforge).isSymbolicLink());
  }));

test('a folder pluto alone is moved to moonforge, and pluto left as a link to it', () =>
  home((shared, start) => {
    made(join(shared, 'pluto'));
    start();
    assert.ok(!lstatSync(join(shared, 'moonforge')).isSymbolicLink());
    assert.equal(readlinkSync(join(shared, 'pluto')), 'moonforge');
    assert.equal(readFileSync(join(shared, 'moonforge', 'kept', 'pluto.code.loop'), 'utf8'), 'li t0, 7');
    assert.ok(!existsSync(join(shared, 'moonforge', 'stops')), 'a server that does not run is not stopped');
  }));

test('a folder moonforge that never moved is used as it is, and nothing is made beside it', () =>
  home((shared, start) => {
    made(join(shared, 'moonforge'));
    const had = everything(join(shared, 'moonforge'));
    assert.equal(start().stderr, '');
    assert.deepEqual(everything(join(shared, 'moonforge')), had);
    assert.deepEqual(readdirSync(shared), ['moonforge']);
  }));

test('where both are folders of their own, or moonforge leads elsewhere, nothing is moved, and it says so', () =>
  home((shared, start) => {
    made(join(shared, 'pluto'));
    made(join(shared, 'moonforge'));
    assert.match(start().stderr, /are both there: .*\/moonforge is used, and .*\/pluto is left as it is/);
    assert.ok(!lstatSync(join(shared, 'pluto')).isSymbolicLink() && !lstatSync(join(shared, 'moonforge')).isSymbolicLink());
    rmSync(join(shared, 'moonforge'), { recursive: true });
    made(join(shared, 'elsewhere'));
    symlinkSync('elsewhere', join(shared, 'moonforge'));
    assert.match(start().stderr, /are both there/);
    assert.equal(readlinkSync(join(shared, 'moonforge')), 'elsewhere', 'a link of somebody else’s is left as it is');
    assert.ok(!lstatSync(join(shared, 'pluto')).isSymbolicLink());
  }));

test('a data folder that was named, MOONFORGE_DATA, is used as it is, and nothing is moved', () =>
  home((shared, start) => {
    made(join(shared, 'pluto'));
    assert.equal(start({ MOONFORGE_DATA: join(shared, 'mine') }).stderr, '');
    assert.ok(!lstatSync(join(shared, 'pluto')).isSymbolicLink());
    assert.ok(!existsSync(join(shared, 'moonforge')));
  }));
