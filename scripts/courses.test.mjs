import { test } from 'node:test';
import assert from 'node:assert/strict';
import { packsOf, standsOf } from '../src/course/packs.ts';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { filesNamed } from '../src/notebook.ts';
import { GIVEN } from '../src/places.ts';
import { INK, inked } from '../src/visuals.ts';
import { execFileSync, spawnSync } from 'node:child_process';
import { broughtOf } from '../src/hall/chosen.ts';
import { largest, ROLES } from '../src/hall/largest.ts';
import { hintsWrong, namesAstray, namesWrong, ownLessons, ownNamesAstray, packed, partOf, partsIn, shaderWrong, standsIn, visualsWrong, wordsWrong } from './courses.mjs';

test('a course is read from its Markdown, and a lesson of it keeps the code that is only words', () => {
  const { workspace, part } = partOf('workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n```python\nshown\n```\n> **Try it.** Do.\n```python start a_b.py\n# not a title\nx = 1\n```\n```python tests\ncheck("x", x, 2)\n```\n```done\nWell.\n```\n```python answer\nx = 2\n```\n', 'x.md');
  assert.deepEqual([workspace, part.id], [{ id: 'w', name: 'W' }, 'w1']);
  const [one] = part.lessons;
  assert.deepEqual([one.id, one.title, one.file, one.start, one.done, one.answer], ['w1-a-b', '1 · First', 'a_b.py', '# not a title\nx = 1', 'Well.', 'x = 2']);
  assert.match(one.lesson, /```python\nshown\n```/);
  const [pack] = packsOf([{ ...workspace, parts: [part, { id: 'No Id', name: 'x', lessons: [] }] }]);
  assert.deepEqual(pack?.parts.map((each) => [each.id, each.lessons.length]), [['w1', 1]]);
  assert.deepEqual(packsOf({}), []);
});

test('with no compiler on the computer the lessons in CUDA are run as the page runs them, all 17, and the check says so', () => {
  const at = (one) => join(import.meta.dirname, '..', 'courses', one);
  let answers = 0;
  for (const [folder, count, ...more] of [['10-cuda', 16], ['20-papers', 1, '--only', 'paper2-product']]) {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', at(folder), at('stands'), ...more], { encoding: 'utf8', env: { PATH: '' } });
    assert.equal(status, 0, stdout + stderr);
    assert.match(stdout, new RegExp(`^${count} lessons\\b.*, 0 wrong\\.`, 'm'));
    assert.doesNotMatch(stdout, /not run/);
    const [, right, of] = /^With no compiler here, CUDA was run as the page runs it: (\d+) of (\d+) answers right\. The slowest: /m.exec(stdout) ?? [];
    assert.ok(right && right === of, stdout);
    answers += Number(right);
  }
  assert.ok(answers >= 17, String(answers));
});

test('a course that is not whole says which file and what is missing', () => {
  assert.throws(() => partOf('project: a | A\n', 'x.md'), /x\.md: no line "workspace: id \| Name"/);
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | One\n\n# First\nWords.\n', 'x.md'), /has no program/);
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | One\n\n# First\n```python start a.py\nx\n', 'x.md'), /does not end/);
});

test('courses come in the order of their numbers, and a folder of stands is read when it is named by itself', () => {
  const at = mkdtempSync(join(tmpdir(), 'courses-'));
  try {
    const part = (folder, file, id) => (mkdirSync(join(at, folder), { recursive: true }), writeFileSync(join(at, folder, file), `workspace: ${id} | ${id}\nproject: ${id}1 | One\n\n# First\n> **Try it.** Do.\n\`\`\`python start ${id}.py\nx = 1\n\`\`\`\n`));
    for (const [folder, id] of [['10-ten', 'ten'], ['2-two', 'two'], ['1-one', 'one']]) part(folder, '01-a.md', id);
    part('1-one', '10-b.md', 'one');
    part('1-one', '2-c.md', 'one');
    mkdirSync(join(at, 'stands'));
    writeFileSync(join(at, 'stands', 'xy.json'), '{"as": "py", "says": "here"}');
    writeFileSync(join(at, 'stands', 'xy.head'), '');
    const folders = ['10-ten', '2-two', '1-one', 'stands'].map((one) => join(at, one));
    assert.deepEqual(partsIn(folders).map(({ workspace }) => workspace.id), ['one', 'one', 'one', 'two', 'ten']);
    assert.deepEqual(Object.keys(standsIn(folders)), ['xy']);
    assert.deepEqual(Object.keys(standsIn([at])), ['xy']);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('a course says the workspace it is in where it is one of its own, and the app is given it', () => {
  const { in: space } = partOf('workspace: road | Road\nproject: nv1 | 1 · One\nin: road | Road to it\n\n# First\nin: nothing\n> **Try it.** Do.\n```python start a.py\nx\n```\n', 'x.md');
  assert.deepEqual(space, { id: 'road', name: 'Road to it' });
  assert.equal(partOf('workspace: w | W\nproject: w1 | One\n\n# First\nin: here | Here\n```python start a.py\nx\n```\n', 'x.md').in, undefined, 'a line of the lesson is not its head');
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | One\nin: No Id | x\n\n# First\n```python start a.py\nx\n```\n', 'x.md'), /No Id is no id/);
  const [pack] = packsOf([{ id: 'road', name: 'Road', in: space, parts: [] }, { id: 'w', name: 'W', in: { id: 'Bad Id', name: 'x' }, parts: [] }]);
  assert.deepEqual(pack.in, space);
  assert.equal(packsOf([{ id: 'w', name: 'W', in: { id: 'Bad Id', name: 'x' }, parts: [] }])[0].in, undefined);
});

test('a lesson’s id is its part and the name of its file, and one whose file is renamed says the id it had, which it keeps', () => {
  const head = 'workspace: w | W\nproject: w1 | One\n\n';
  const [was] = partOf(`${head}# First\n> **Try it.** Do.\n\`\`\`python start pairs.py\nx\n\`\`\`\n`, 'x.md').part.lessons;
  const [now] = partOf(`${head}# First, renamed\n> **Try it.** Do.\n\`\`\`python start two_sums.py id=w1-pairs\nx\n\`\`\`\n`, 'x.md').part.lessons;
  assert.deepEqual([was.id, now.id, now.file, 'fixed' in now], ['w1-pairs', 'w1-pairs', 'two_sums.py', false]);
  assert.throws(() => partOf(`${head}# First\n\`\`\`python start a.py id=Not.One\nx\n\`\`\`\n`, 'x.md'), /says id=Not\.One/);
});

test('every closing sentence of every course is one line that is whole when it is drawn, a link allowed and no tag, and no check’s name has code marks, for it is shown as it stands', () => {
  const folders = readdirSync(join(import.meta.dirname, '..', 'courses')).map((one) => join(import.meta.dirname, '..', 'courses', one));
  const lessons = partsIn(folders).flatMap(({ part }) => part.lessons);
  const closing = lessons.filter((one) => one.done !== undefined);
  assert.ok(closing.some((one) => one.done.includes('`')));
  for (const { id, done } of closing) {
    assert.ok(done, `${id} closes with nothing`);
    // A link is drawn as one, and only to an address a page may follow; a tag would be shown as text, so none is written.
    const words = done.replace(/`[^`]+`/g, 'code').replace(/\*\*[^*]+\*\*/g, 'strong').replace(/\[[^\]]+\]\([^)]+\)/g, 'link');
    assert.doesNotMatch(words, /`|\*\*|<[a-z/!]|^([-+*>|]|#+|\d+[.)])\s/i, `${id} has a mark that is not closed, a tag, or begins as a list, a heading or a quote does`);
  }
  for (const { id, tests = '' } of lessons) for (const [, , name] of tests.matchAll(/\bcheck\(\s*f?(['"])((?:\\.|(?!\1).)*)\1/g)) assert.doesNotMatch(name, /`|\*\*\S+\*\*/, `${id}: a check called ${name}`);
});

test('a course whose names stray from the convention is warned of each, with how it strays', () => {
  const lesson = (title) => `# ${title}\n> **Try it.** Do.\n\`\`\`python start ${title.length}.py\nx = 1\n\`\`\`\n`;
  const part = (course, id, name, ...titles) => ({ ...partOf(`workspace: w | ${course}\nproject: ${id} | ${name}\n\n${titles.map(lesson).join('')}`, `${id}.md`) });
  const wrong = namesAstray([
    part('Machine Learning', 'a1', '01 · Lists', 'BeginnerLessons', '3 · Loops', 'Sorting (revised)'),
    part('Machine Learning', 'a2', 'Graphs', 'graphs'),
    part('Machine Learning', 'a3', '4 · Trees', 'Trees'),
  ]);
  assert.deepEqual(wrong, [
    'a1.md: "Machine Learning" has a capital on every word: only its first word and names have one',
    'a1.md: "01 · Lists" is numbered as "01 ·": write it "1 · Lists"',
    'a1.md: "BeginnerLessons" writes "BeginnerLessons" as one word in code style: write it in words, "Beginner lessons"',
    'a1.md: "3 · Loops" has a number of its own: a lesson is numbered by its place in its part, so its title has none',
    'a1.md: "Sorting (revised)" says what state it is in ("(revised)"): that belongs in its history or a note',
    'a2.md: "Graphs" has no number: the parts of a course are numbered, "1 · Title"',
    'a2.md: "graphs" begins with a small letter',
    'a2.md: "Graphs" has no number, and the others beside it have: a series is numbered all through, or not at all',
    'a3.md: "4 · Trees" is numbered 4 and stands 3rd',
  ]);
  assert.deepEqual(namesAstray([part('GPUs', 'gpu3', '3 · Computing', 'Kernels')], { w: ['1 · One', '2 · Two'] }), [], 'a course goes on from the parts the app gives it');
});

test('a course whose name strays from the convention is warned of, and the check still passes', () => {
  const folder = mkdtempSync(join(tmpdir(), 'astray-'));
  try {
    mkdirSync(join(folder, 'beginner'));
    writeFileSync(join(folder, 'beginner', '1-lessons.md'), 'workspace: beginner | BeginnerLessons\nproject: beginner1 | 01 · Lists (revised)\n\n# Machine Learning\nWords.\n\n> **Try it.** Run it.\n```js start first.js\nconsole.log(1);\n```\n');
    // It ends with 0, or execFileSync throws.
    const said = execFileSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', join(folder, 'beginner')], { encoding: 'utf8' });
    assert.match(said, /^warning: .*"BeginnerLessons" writes "BeginnerLessons" as one word in code style/m);
    assert.match(said, /^warning: .*"01 · Lists \(revised\)" says what state it is in/m);
    assert.match(said, /^warning: .*"Machine Learning" has a capital on every word/m);
    assert.doesNotMatch(said, /^wrong:/m);
    assert.match(said, /1 lessons in 1 parts, 0 wrong, 4 names stray from the convention \(a warning\)/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test("a stray title, a number out of its place and a stray part name of the app's own lessons are each warned of with their file", () => {
  const { astray, looked } = ownNamesAstray(
    [
      { file: 'src/labs.ts', titles: ['1 · Add up with a loop', 'BeginnerLessons'] },
      { file: 'src/course/gpu.ts', titles: ['1 · One small program', '3 · Each one knows its place'] },
    ],
    { learning: ['1 · Add up with a loop', '2 · A list in memory (revised)'] },
  );
  assert.deepEqual(astray, [
    'src/labs.ts: "BeginnerLessons" writes "BeginnerLessons" as one word in code style: write it in words, "Beginner lessons"',
    'src/labs.ts: "BeginnerLessons" has no number, and the others beside it have: a series is numbered all through, or not at all',
    'src/course/gpu.ts: "3 · Each one knows its place" is numbered 3 and stands 2nd',
    'src/places.ts: "2 · A list in memory (revised)" says what state it is in ("(revised)"): that belongs in its history or a note',
  ]);
  assert.equal(looked, 6);
});

test("the names of the app's own lessons and of the parts they stand in are all looked at", async () => {
  const { LABS } = await import('../src/labs.ts');
  const { GPU_1, GPU_2 } = await import('../src/course/gpu.ts');
  const own = await ownLessons();
  assert.deepEqual(
    own.map(({ file, titles }) => [file, titles.length]),
    [
      ['src/labs.ts', LABS.length],
      ['src/course/gpu.ts', GPU_1.length],
      ['src/course/gpu.ts', GPU_2.length],
    ],
  );
  const parts = Object.values(GIVEN).flat().length;
  // Whether one strays is a warning, and no test holds it: only that each was looked at.
  const { looked } = ownNamesAstray(own, GIVEN);
  assert.equal(looked, LABS.length + GPU_1.length + GPU_2.length + parts);
  assert.ok(looked >= 17 + 6, `only ${looked} names were looked at: the app has 17 lessons of its own and 6 parts they stand in`);
});

test("a stray name among the app's own lessons is warned of where the check runs, and leaves its exit code at 0", () => {
  const folder = mkdtempSync(join(tmpdir(), 'own-astray-'));
  try {
    mkdirSync(join(folder, 'beginner'));
    writeFileSync(join(folder, 'beginner', '1-lessons.md'), 'workspace: beginner | Beginner lessons\nproject: beginner1 | 1 · Lists\n\n# Machine learning\nWords.\n\n> **Try it.** Run it.\n```js start first.js\nconsole.log(1);\n```\n');
    // The first lesson of LABS is renamed as it is loaded, for this run alone, whatever it is called: so is the part it stands in, in
    // src/places.ts. No name of today's is written here, so none renamed later fails this test.
    const hooks = `export async function load(url, context, next) {
      const got = await next(url, context);
      return url.endsWith('/src/labs.ts') ? { ...got, source: String(got.source) + "\\nLABS[0].title = 'BeginnerLessons';\\n" } : got;
    }`;
    const register = `import { register } from 'node:module'; register(${JSON.stringify(`data:text/javascript,${encodeURIComponent(hooks)}`)});`;
    // It ends with 0, or execFileSync throws.
    const said = execFileSync(process.execPath, ['--import', `data:text/javascript,${encodeURIComponent(register)}`, join(import.meta.dirname, 'courses.mjs'), 'check', join(folder, 'beginner')], { encoding: 'utf8' });
    assert.match(said, /^warning: src\/labs\.ts: "BeginnerLessons" writes "BeginnerLessons" as one word in code style/m);
    assert.match(said, /^warning: src\/places\.ts: "(1 · )?BeginnerLessons" writes "BeginnerLessons" as one word in code style/m);
    assert.doesNotMatch(said, /^wrong:/m);
    assert.match(said, /1 lessons in 1 parts, 0 wrong, \d+ names stray from the convention \(a warning\)/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('what the check needs to work it still refuses: a part with no name, and two of one id', () => {
  const lesson = '# First\n> **Try it.** Do.\n```python start a.py\nx = 1\n```\n';
  assert.throws(() => partOf(`workspace: w | W\nproject: w1 | \n\n${lesson}`, 'x.md'), /x\.md: the line "project: w1 \|" gives no name: write one after the bar/);
  assert.throws(() => partOf(`workspace: w |\nproject: w1 | One\n\n${lesson}`, 'x.md'), /no line "workspace: id \| Name"/);
  const one = partOf(`workspace: w | W\nproject: w1 | One\n\n${lesson}`, 'x.md');
  assert.throws(() => packed([one, { ...one, file: 'y.md' }]), /two lessons or parts are called w1/);
});

test('a lesson whose id ends in -py is packed with the id of the lesson it takes the place of, and the app reads it; no other lesson says one', () => {
  const lesson = (title, says) => `# ${title}\n> **Try it.** Do.\n\`\`\`python start ${says}\nx = 1\n\`\`\`\n`;
  const part = partOf(`workspace: w | W\nproject: w1 | 1 · One\njoins: p | P\n\n${lesson('First', 'known.py id=w1-known-py')}${lesson('Second', 'happy.py')}`, 'x.md');
  const packs = packed([part]);
  assert.deepEqual(packs[0].parts[0].lessons.map((one) => [one.id, one.was, 'was' in one]), [['w1-known-py', 'w1-known', true], ['w1-happy', undefined, false]]);
  assert.deepEqual(packsOf(packs)[0].parts[0].lessons.map((one) => one.was), ['w1-known', undefined]);
});

test('a lesson turned into Python is refused where the old one still ships, in its part or in another, and where two would take one’s place', () => {
  const part = (id, ...says) => partOf(`workspace: ${id} | W\nproject: ${id}1 | 1 · One\n\n${says.map((one, at) => `# Lesson ${at}\n> **Try it.** Do.\n\`\`\`python start ${one}\nx = 1\n\`\`\`\n`).join('')}`, `${id}.md`);
  const ships = /w1-known-py takes the place of w1-known, which still ships: take the old lesson out/;
  assert.throws(() => packed([part('w', 'known.py', 'turned.py id=w1-known-py')]), ships);
  assert.throws(() => packed([part('w', 'turned.py id=w1-known-py'), part('v', 'other.py id=w1-known')]), ships);
  assert.throws(() => packed([part('w', 'turned.py id=w1-known-py'), part('v', 'other.py id=w1-known-py')]), /two lessons take the place of w1-known, both called w1-known-py/);
  // The check says so and fails, as the build does.
  const folder = mkdtempSync(join(tmpdir(), 'turned-'));
  try {
    writeFileSync(join(folder, '1-one.md'), `workspace: w | W\nproject: w1 | 1 · One\n\n${['known.py', 'turned.py id=w1-known-py'].map((one, at) => `# Lesson ${at}\nWords.\n\n> **Try it.** Do.\n\`\`\`python start ${one}\nx = 1\n\`\`\`\n`).join('')}`);
    assert.throws(() => execFileSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', folder], { encoding: 'utf8', stdio: 'pipe' }), (error) => error.status !== 0 && ships.test(error.stderr));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a course that joins a project is one part of it, after its own and those the app gives it, and its parts are folders in it', () => {
  const lesson = (title, file) => `# ${title}\n> **Try it.** Do.\n\`\`\`python start ${file}.py\nx = 1\n\`\`\`\n`;
  const part = (course, name, id, partName, joins, ...titles) => partOf(`workspace: ${course} | ${name}\nproject: ${id} | ${partName}\n${joins ? `joins: ${joins}\n` : ''}\n${titles.map((one, at) => lesson(one, `${id}${at}`)).join('')}`, `${id}.md`);
  const packs = packed(
    [
      part('prob', 'Probability', 'prob1', '1 · Chance', null, 'Coins'),
      part('info', 'Information theory', 'info1', '1 · Surprise', 'prob | Probability', 'Bits'),
      part('ml', 'Probability for ML', 'ml1', '1 · Drawing', 'prob | Probability', 'Draw', 'Again'),
      part('ml', 'Probability for ML', 'ml2', '2 · Given', 'prob | Probability', 'Hats'),
      part('talk', 'Talking to a model', 'talk1', '1 · In and out', 'ai | Building with AI', 'Words'),
      part('asm', 'Numbers on a machine', 'num1', '1 · Whole numbers', 'learning | Assembly', 'Bits that count'),
    ],
    { learning: ['1 · Add up with a loop', '2 · A list in memory'] },
  );
  assert.deepEqual(packs.map((one) => [one.id, one.name, one.parts.map((each) => [each.id, each.name, each.was])]), [
    ['prob', 'Probability', [['prob1', '1 · Chance', undefined], ['info', '2 · Information theory', ['info1']], ['ml', '3 · Probability for ML', ['ml1', 'ml2']]]],
    ['ai', 'Building with AI', [['talk', '1 · Talking to a model', ['talk1']]]],
    ['learning', 'Assembly', [['asm', '3 · Numbers on a machine', ['num1']]]],
  ]);
  const [, info, ml] = packs[0].parts;
  assert.deepEqual(info.lessons.map((one) => [one.id, one.title, one.group]), [['info1-info10', '1 · Bits', undefined]], 'a course of one part is one part holding its lessons');
  assert.deepEqual(ml.lessons.map((one) => [one.id, one.group?.name]), [['ml1-ml10', '1 · Drawing'], ['ml1-ml11', '1 · Drawing'], ['ml2-ml20', '2 · Given']], 'one of several holds its parts as numbered folders, in their order, with the lessons’ ids as they were');
  assert.equal(packsOf(packs)[0].parts[2].was.join(), 'ml1,ml2');
  assert.equal(packsOf(packs)[0].parts[2].lessons[2].group.id, 'ml2');
  assert.throws(() => packed([part('info', 'Information theory', 'info1', '1 · Surprise', 'prob | Probability', 'Bits'), part('prob', 'Probability', 'prob1', '1 · Chance', null, 'Coins')]), /Information theory joins Probability and comes before it/);
  assert.throws(() => packed([part('prob', 'Probability', 'prob1', '1 · Chance', null, 'Coins'), part('info', 'Information theory', 'info1', '1 · Surprise', 'prob | Chance and more', 'Bits')]), /joins prob as "Chance and more", and it is called Probability/);
  assert.throws(() => packed([part('ml', 'M', 'ml1', '1 · A', 'prob | P', 'A'), part('ml', 'M', 'ml2', '2 · B', 'nn | N', 'B')]), /do not all say the same "joins:"/);
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | 1 · One\nin: x | X\njoins: y | Y\n\n# First\n```python start a.py\nx\n```\n', 'x.md'), /both "in:" and "joins:"/);
});

test('the courses that ship come to eighteen projects of Learning, in their order', () => {
  const packs = packed(partsIn([join(import.meta.dirname, '..', 'courses')]), GIVEN).filter((one) => !one.in);
  assert.deepEqual(packs.map((one) => one.name), ['GPUs', 'Data structures and algorithms', 'Search and reasoning', 'System design', 'Machine learning', 'Neural networks', 'Language models', 'Reinforcement learning', 'LLVM', 'CUDA', 'Linear algebra', 'Probability and statistics', 'Calculus and optimisation', 'Assembly', 'The papers that led to language models', 'Building with AI', 'Reading an ML paper', 'Running models']);
});

test('every lesson that ships is packed with its words, and the app reads every one of them, those of a joined course too', () => {
  const folder = join(import.meta.dirname, '..', 'courses');
  // The languages a stand teaches the app first, as the app reads them before the courses.
  standsOf(standsIn([folder]));
  const packs = packed(partsIn([folder]), GIVEN);
  const read = packsOf(packs);
  for (const pack of packs)
    for (const part of pack.parts) {
      for (const one of part.lessons) assert.ok(one.lesson.trim().length > 40, `${pack.id}/${part.id}/${one.id} has no words`);
      const got = read.find((each) => each.id === pack.id)?.parts.find((each) => each.id === part.id)?.lessons ?? [];
      assert.equal(got.length, part.lessons.length, `${pack.id}/${part.id}: the app reads ${got.length} of its ${part.lessons.length} lessons`);
    }
});

test('every step and example that is packed is read by the app, and every file a lesson names is there', () => {
  const folder = join(import.meta.dirname, '..', 'courses');
  // The languages a stand teaches the app first, or every lesson in one of them would be left out.
  standsOf(standsIn([folder]));
  const packs = packed(partsIn([folder]), GIVEN);
  const read = new Map(packsOf(packs).flatMap((pack) => pack.parts.flatMap((part) => part.lessons.map((one) => [one.id, one]))));
  const missing = [];
  for (const one of packs.flatMap((pack) => pack.parts.flatMap((part) => part.lessons))) {
    const files = [read.get(one.id), ...(read.get(one.id)?.steps ?? [])].filter(Boolean).map(({ id, file }) => ({ id, file }));
    for (const step of [one, ...(one.steps ?? []), ...(one.examples ?? [])]) if (!files.some(({ id }) => id === step.id)) missing.push(`${one.id}: ${step.file} is packed and not read`);
    for (const name of filesNamed(one.lesson)) if (!files.some(({ file }) => file === name)) missing.push(`${one.id}: its words name ${name}, which is not there`);
  }
  assert.deepEqual(missing, []);
});

/** A lesson of three steps: the first, one that goes on from it, and one that begins anew. */
const STEPPED = `workspace: w | W
project: w1 | 1 · One

# First
The words of the first.

> **Try it.** Make it two.

\`\`\`python start a.py
x = 1
\`\`\`
\`\`\`python tests
check('x', lambda: x, 2)
\`\`\`
\`\`\`python answer
x = 2
\`\`\`

The words of the second.

> **Then.** Make y four.

\`\`\`python start b.py on
y = x
\`\`\`
\`\`\`python tests
check('y', lambda: y, 4)
\`\`\`
\`\`\`done
Four.
\`\`\`
\`\`\`python answer
x = 2
y = x * 2
\`\`\`

The words of the third.

> **Further.** Print it.

\`\`\`python start c.py
print('nothing yet')
\`\`\`
\`\`\`expect
it
\`\`\`
\`\`\`python answer
print('it')
\`\`\`
`;

test('a lesson may have several steps, each its own program with its own checks and answer after its own words, and one that goes on begins as the answer above it', () => {
  const [one] = partOf(STEPPED, 'x.md').part.lessons;
  assert.deepEqual([one.id, one.file, one.start, one.tests, one.answer], ['w1-a', 'a.py', 'x = 1', "check('x', lambda: x, 2)", 'x = 2']);
  assert.deepEqual(one.cells, ['The words of the first.\n\n> **Try it.** Make it two.', 'The words of the second.\n\n> **Then.** Make y four.', 'The words of the third.\n\n> **Further.** Print it.']);
  const [second, third] = one.steps;
  assert.deepEqual([second.id, second.file, second.start, second.done, second.on], ['w1-a--s-b', 'b.py', 'x = 2\n\n\ny = x', 'Four.', true], 'a step is named after its file');
  assert.deepEqual([third.id, third.start, third.expect, third.on], ['w1-a--s-c', "print('nothing yet')", ['it'], undefined]);
  // The app is given the words of each step with its file under them, and no answer.
  assert.equal(one.lesson, 'The words of the first.\n\n> **Try it.** Make it two.\n\n```file\na.py\n```\n\nThe words of the second.\n\n> **Then.** Make y four.\n\n```file\nb.py\n```\n\nThe words of the third.\n\n> **Further.** Print it.\n\n```file\nc.py\n```');
  const [pack] = packed([partOf(STEPPED, 'x.md')]);
  const given = pack.parts[0].lessons[0];
  // A step that goes on is given as such with its own code alone, so that the answer above it is not in what the app is given.
  assert.deepEqual(given.steps, [{ id: 'w1-a--s-b', file: 'b.py', start: 'y = x', tests: "check('y', lambda: y, 4)", done: 'Four.', on: true }, { id: 'w1-a--s-c', file: 'c.py', start: "print('nothing yet')", expect: ['it'] }]);
  assert.ok(!JSON.stringify(pack).includes('answer'), 'no answer is given to the app');
  assert.ok(!JSON.stringify(pack).includes('x = 2'), 'nor the answer of a step in the start of the one that goes on from it');
  // The app reads each step as a lab of its own, with the lesson's words.
  const [lab] = packsOf([pack])[0].parts[0].lessons;
  assert.deepEqual(lab.steps.map((step) => [step.id, step.kind, step.title, step.file, step.lesson === lab.lesson]), [['w1-a--s-b', 'program', '1 · First, step 2', 'b.py', true], ['w1-a--s-c', 'program', '1 · First, step 3', 'c.py', true]]);
  assert.deepEqual(lab.steps.map((step) => step.on ?? false), [true, false], 'and knows which goes on from the step above');
  // A lesson of one step is given as it was, its words alone.
  const [single] = partOf('workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n```python start a.py\nx = 1\n```\n', 'x.md').part.lessons;
  assert.deepEqual([single.lesson, single.steps], ['Words.\n\n> **Try it.** Do.', []]);
});

/** STEPPED with these hints after its first program, each a block. */
const hinting = (...hints) => STEPPED.replace("check('x', lambda: x, 2)\n```\n", (tests) => tests + hints.map((one) => `\`\`\`hint\n${one}\n\`\`\`\n`).join(''));

test('hints stand after the program they are of, are packed with it in their order, and the app reads them with it', () => {
  const both = hinting('What is it now?', 'How far is two\nfrom **that**?').replace('```done\nFour.', '```hint\nWhat is four of?\n```\n```hint\nIs it on the line above?\n```\n```done\nFour.');
  const read = partOf(both, 'x.md');
  const [one] = read.part.lessons;
  assert.deepEqual([one.hints, one.steps.map((step) => step.hints)], [['What is it now?', 'How far is two\nfrom **that**?'], [['What is four of?', 'Is it on the line above?'], undefined]]);
  assert.deepEqual([wordsWrong(one), hintsWrong(one)], [[], []]);
  const [plain] = partOf(STEPPED, 'x.md').part.lessons;
  assert.deepEqual([one.lesson, one.id], [plain.lesson, plain.id], 'they are not among its words');
  const [pack] = packed([read]);
  const given = pack.parts[0].lessons[0];
  assert.deepEqual([given.hints, given.steps.map((step) => step.hints)], [one.hints, one.steps.map((step) => step.hints)]);
  const [lab] = packsOf([pack])[0].parts[0].lessons;
  assert.deepEqual([lab.hints, lab.steps.map((step) => step.hints)], [one.hints, one.steps.map((step) => step.hints)]);
  // A shader is judged by what its picture shows, and has them as any other step.
  const shader = { id: 'w1-s', title: '1 · S', lesson: 'Words.', file: 's.glsl', start: 'x', expect: ['at 0 0 lit: It is dark.'], hints: ['One?', 'Two?'] };
  assert.deepEqual(packsOf([{ id: 'w', name: 'W', parts: [{ id: 'w1', name: 'P', lessons: [shader] }] }])[0].parts[0].lessons[0].hints, ['One?', 'Two?']);
});

test('lines that may come in any order stand in a block of their own, beside those that have one, and the app is given both', () => {
  const both = STEPPED.replace('```expect\nit\n```', '```expect any order\none\ntwo\n\ntwo\n```\n```expect\ntwo\nor 2\nit\n```').replace("```python tests\ncheck('x', lambda: x, 2)\n```", '```expect any order\nx\n```');
  const read = partOf(both, 'x.md');
  const [one] = read.part.lessons;
  assert.deepEqual([one.tests, one.expect, one.anyOrder], [undefined, undefined, ['x']]);
  assert.deepEqual([one.steps[1].anyOrder, one.steps[1].expect], [['one', 'two', 'two'], ['two\n2', 'it']]);
  const [pack] = packed([read]);
  const [lab] = packsOf([pack])[0].parts[0].lessons;
  assert.deepEqual([lab.anyOrder, lab.steps[0].anyOrder, lab.steps[1].anyOrder, lab.steps[1].expect], [['x'], undefined, ['one', 'two', 'two'], ['two\n2', 'it']]);
  // A program judged by them alone is judged, so it may have hints.
  assert.deepEqual(hintsWrong({ file: 'a.py', start: 'x = 1', anyOrder: ['x'], hints: ['One?', 'Two?'] }), []);
});

test('lines in any order are refused where there are none, and for a shader, whose places are no lines', () => {
  assert.throws(() => partOf(STEPPED.replace('```expect\nit\n```', '```expect any order\n\n```'), 'x.md'), /x\.md: "1 · First" has an expect any order with no line in it: write each line that has to be printed/);
  const shader = 'workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n```glsl start a.glsl\nx\n```\n```expect any order\nat 0 0 lit\n```\n';
  assert.throws(() => partOf(shader, 'x.md'), /expect any order for a shader, whose expect is the places its picture is looked at/);
});

test('a lesson without hints is packed as it was, letter for letter', () => {
  const read = partOf(STEPPED, 'x.md');
  const [plain] = packed([read]);
  assert.equal(
    JSON.stringify(plain.parts[0].lessons[0]),
    JSON.stringify({ id: 'w1-a', title: '1 · First', lesson: read.part.lessons[0].lesson, file: 'a.py', start: 'x = 1', tests: "check('x', lambda: x, 2)", steps: [{ id: 'w1-a--s-b', file: 'b.py', start: 'y = x', tests: "check('y', lambda: y, 4)", done: 'Four.', on: true }, { id: 'w1-a--s-c', file: 'c.py', start: "print('nothing yet')", expect: ['it'] }] }),
  );
  const [lab] = packsOf([plain])[0].parts[0].lessons;
  assert.ok(!('hints' in lab) && lab.steps.every((step) => !('hints' in step)));
});

test('a hint over 40 words, one alone or more than four, and one with a line of an answer are refused, and so is one after an example', () => {
  const said = (...hints) => hintsWrong(partOf(hinting(...hints), 'x.md').part.lessons[0]);
  const many = (n) => Array.from({ length: n }, () => 'word').join(' ');
  assert.deepEqual(said(many(40), many(3)), []);
  assert.deepEqual(said(many(41), many(3)), ['hint 1 of a.py has 41 words, and at most 40 are read']);
  assert.deepEqual(said('One?'), ['a.py has one hint alone: write two to four, the first a question that points at the idea']);
  assert.deepEqual(said('1?', '2?', '3?', '4?', '5?'), ['a.py has 5 hints: write two to four']);
  assert.deepEqual(said('One?', ''), ['hint 2 of a.py is empty: write what it says, or take it out']);
  assert.deepEqual(said('One?', 'Write `x = 2` there.'), ['hint 2 of a.py has a line of its answer in it, "x = 2": say what it does, and leave the line to be written']);
  assert.throws(() => partOf(STEPPED.replace('```python start a.py', '```python example walk.py\nw = 1\n```\n```hint\nWhy?\n```\n```python start a.py'), 'x.md'), /has hint after the example walk\.py: an example is run and not judged, so it has no hint/);
  assert.throws(() => partOf(STEPPED.replace('The words of the first.', '```hint\nWhy?\n```'), 'x.md'), /has hint before its program/);
  // One that nobody could open: a program with nothing to check has no Check my answer to stand under.
  assert.deepEqual(hintsWrong({ file: 'a.py', start: 'x = 1', hints: ['One?', 'Two?'] }), ['a.py has hints and no tests or expect: a hint stands under Check my answer, and it has none']);
  // Hints of a further step are held to the same, and a long dash is refused in one as in any words.
  assert.deepEqual(hintsWrong({ file: 'a.py', start: '', steps: [{ file: 'b.py', start: '', tests: 'x', hints: ['One?'] }] }), ['b.py has one hint alone: write two to four, the first a question that points at the idea']);
  assert.deepEqual(wordsWrong(partOf(hinting('One \u2014 or two?', 'Two?'), 'x.md').part.lessons[0]), ['has a long dash or a tab']);
});

test('a line of an answer counts in a hint by its names and numbers: a bracket, a return, a remark or a line the learner has already does not', () => {
  const said = (answer, hint, more = {}) => hintsWrong({ file: 'a.py', start: 'def f(a, b):\n    c = a', tests: 'x', answer, hints: ['One?', hint], ...more }).length;
  for (const answer of ['return end', 'return', ')', '])', 'else:', 'try:', 'out = []', 'while ready:', 'break', '# add the two', 'def f(a, b):', '    c = a']) assert.equal(said(answer, `Write \`${answer.trim()}\` there, and add the two, while ready.`), 0, answer);
  for (const [answer, hint] of [
    ['    total += one', 'What does `total += one` do?'],
    ['total += one  # so far', 'total+=one'],
    ['for one in row:', 'Go on for one in row.'],
    ['return end if done == n else None', 'Give `end if done == n else None`.'],
    ['a = seen.get(at - k, 0)', '`a` = `seen.get(at - k, 0)`'],
  ]) assert.equal(said(answer, hint), 1, answer);
  assert.equal(said('total += one', 'What does `subtotal += one` do?'), 0, 'a name is taken whole');
  assert.equal(said('x = 1', 'Write y = 2.', { others: [{ name: 'other', code: 'y = 2' }] }), 1, 'and any right answer is held so');
  assert.equal(said('x = 1', 'Is y = 2 right?', { fails: [{ name: 'wrong', code: 'y = 2' }] }), 0, 'one that must fail is no answer');
  assert.equal(said('float d = 1.0; // far', 'Is it float d = 1.0?', { file: 'a.glsl' }), 1);
});

test('the course check refuses what is wrong with a hint, and passes a lesson whose hints are right', () => {
  const at = mkdtempSync(join(tmpdir(), 'hints-'));
  const checked = (...hints) => {
    writeFileSync(join(at, '01-a.md'), hinting(...hints));
    const { status, stdout } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', at], { encoding: 'utf8' });
    return [status, stdout.split('\n').filter((line) => line.startsWith('wrong: '))];
  };
  try {
    assert.deepEqual(checked('What is it now?', 'How far is two from that?'), [0, []]);
    assert.deepEqual(checked('What is it now?'), [1, ['wrong: w1-a: a.py has one hint alone: write two to four, the first a question that points at the idea']]);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('the course check keeps the first 65,536 bytes of what a program prints, as the computer does, and refuses an answer whose checks are cut', () => {
  const at = mkdtempSync(join(tmpdir(), 'loud-'));
  // Beside the words there are 26 bytes: the two marks and the check, each with the end of its line, and that of the words.
  const answer = (name, letters) => `\`\`\`python answer${name}\ndef f():\n    print("é" * ${letters})\n    return 1\n\`\`\`\n`;
  try {
    writeFileSync(join(at, '01-a.md'), `workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n\n\`\`\`python start a.py\ndef f():\n    pass\n\`\`\`\n\`\`\`python tests\ncheck("one", f, 1)\n\`\`\`\n${answer('', 1)}${answer(' all-that-is-kept', (65_536 - 26) / 2)}${answer(' one-letter-more', (65_536 - 26) / 2 + 1)}${answer(' far-more', 400_000)}`);
    const { status, stdout } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', at], { encoding: 'utf8' });
    const says = 'is not right: It printed more than is kept, so not every check could be looked at. Print less, and check it again.';
    assert.deepEqual(stdout.split('\n').filter((line) => line.startsWith('wrong: ')), ['far-more', 'one-letter-more'].map((name) => `wrong: w1-a: its answer "${name}" ${says}`));
    assert.equal(status, 1);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('every challenge that ships has hints for each program that is judged, the first of them a question', () => {
  for (const [course, count] of [['81-dsa-challenges', 5], ['82-lm-challenges', 4]]) {
    const lessons = partsIn([join(import.meta.dirname, '..', 'courses', course)]).flatMap(({ part }) => part.lessons);
    const judged = lessons.flatMap((one) => [one, ...one.steps]).filter((one) => one.tests || one.expect || one.anyOrder);
    assert.equal(judged.length, count);
    for (const one of judged) {
      assert.ok(one.hints?.length >= 2, `${one.file} has hints`);
      assert.match(one.hints[0], /\?$/, `the first hint of ${one.file} asks`);
    }
    for (const one of lessons) assert.deepEqual(hintsWrong(one), []);
  }
});

test('a step whose file is renamed keeps the id its old name gave it, by id=', () => {
  const text = 'workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n```python start a.py\nx = 1\n```\nMore.\n\n> **Then.** Do.\n```python start better.py id=b\nx\n```\n';
  assert.deepEqual(partOf(text, 'x.md').part.lessons[0].steps.map((one) => [one.id, one.file]), [['w1-a--s-b', 'better.py']]);
});

test('a step that cannot be read says which lesson and why', () => {
  const head = 'workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n```python start a.py\nx = 1\n```\n';
  assert.throws(() => partOf(`${head}More.\n\n> **Then.** Do.\n\`\`\`js start b.js\nlet x\n\`\`\`\n`, 'x.md'), /has a step in js, and begins in python/);
  assert.throws(() => partOf(`${head}More.\n\n> **Then.** Do.\n\`\`\`python start a.py\nx\n\`\`\`\n`, 'x.md'), /two programs called a\.py/);
  assert.throws(() => partOf(`${head}More.\n\n> **Then.** Do.\n\`\`\`python start b.py on\nx\n\`\`\`\n`, 'x.md'), /goes on from the step above, which has no answer/);
  assert.throws(() => partOf(`${head}\`\`\`python start b.py\nx\n\`\`\`\n`, 'x.md'), /step 2 with no words of its own/);
  assert.throws(() => partOf(`${head}More.\n\`\`\`python start b.py id=B_x\nx\n\`\`\`\n`, 'x.md'), /a step's id is small letters, digits and dashes/);
  const two = (first, second) => `${head}More.\n\n> **Then.** Do.\n\`\`\`python start ${first}\nx\n\`\`\`\nMore.\n\n> **Then.** Do.\n\`\`\`python start ${second}\nx\n\`\`\`\n`;
  assert.throws(() => partOf(two('b-c.py', 'b_c.py'), 'x.md'), /two steps whose files give them one id, w1-a--s-b-c/);
  assert.throws(() => partOf(two('b.py', 'c.py id=b'), 'x.md'), /two steps whose files give them one id, w1-a--s-b/);
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n```python start a.py on\nx\n```\n', 'x.md'), /begins with a program that goes on/);
});

test('each text cell of a lesson is held to 150 words by itself, the first ends with Try it, and each step after it with Then or Further', () => {
  const [one] = partOf(STEPPED, 'x.md').part.lessons;
  assert.deepEqual(wordsWrong(one), []);
  const many = (n) => Array.from({ length: n }, () => 'word').join(' ');
  // Three cells of a hundred words each: 300 in the lesson, and none of them over.
  assert.deepEqual(wordsWrong({ ...one, cells: [`${many(100)}\n\n> **Try it.** Do.`, `${many(100)}\n\n> **Then.** Do.`, `${many(100)}\n\n> **Further.** Do.`] }), []);
  assert.deepEqual(wordsWrong({ ...one, cells: [one.cells[0], `${many(160)}\n\n> **Then.** Do.`] }), ['text cell 2 has 162 words, and at most 150 are read']);
  assert.deepEqual(wordsWrong({ ...one, cells: [one.cells[0], 'Words, and nothing to do.'] }), ['text cell 2 does not end with "> **Then.**", "> **Further.**" or "> **Try it.**" and one more thing to do']);
  assert.deepEqual(wordsWrong({ ...one, cells: ['> **Then.** Do.', one.cells[1]] }), ['text cell 1 does not end with "> **Try it.**" and one thing to do']);
  // A lesson of one cell is as it was.
  assert.deepEqual(wordsWrong({ lesson: `${many(151)}\n\n> **Try it.** Do.`, start: '' }), ['154 words, and at most 150 are read']);
});

test('every lesson of the neuron part goes on past its first exercise: a step or two after it, each file under its own words', () => {
  const [part] = partsIn([join(import.meta.dirname, '..', 'courses', '4-nn')]).filter(({ part: one }) => one.id === 'nn1');
  assert.equal(part.part.lessons.length, 5);
  for (const one of part.part.lessons) {
    assert.ok(one.steps.length >= 1 && one.steps.length <= 2, `${one.id} has ${one.steps.length} steps after its first`);
    const named = [...one.lesson.matchAll(/^```file\n(.+)\n```$/gm)].map((each) => each[1]);
    assert.deepEqual(named, [one.file, ...one.steps.map((step) => step.file)], `${one.id} names each file once, in its order`);
    assert.deepEqual(wordsWrong(one), []);
  }
});

/** A lesson that begins with an example, has two text cells in a row, and ends on a text cell. */
const EXAMPLED = `workspace: w | W
project: w1 | 1 · One

# Walk a list
Here is a walk along a list, to run and read.

\`\`\`python example walk.py
for one in [3, 1, 4]:
    print(one)
\`\`\`

It printed each number on a line of its own.

<!-- cell -->

Now you.

> **Try it.** Write \`total(numbers)\`.

\`\`\`python start total.py
def total(numbers):
    return 0
\`\`\`
\`\`\`python tests
check('three', lambda: total([3, 1, 4]), 8)
\`\`\`
\`\`\`python answer
def total(numbers):
    return sum(numbers)
\`\`\`

## What you have built
A walk, and a sum along it.
`;

test('an example is a cell that is run and not judged: it may stand first, the lesson keeps the id of its first judged program, and it is packed with no checks', () => {
  const [one] = partOf(EXAMPLED, 'x.md').part.lessons;
  assert.deepEqual([one.id, one.file, one.start, one.steps], ['w1-total', 'total.py', 'def total(numbers):\n    return 0', []]);
  assert.deepEqual(one.examples, [{ id: 'w1-total--e-walk', file: 'walk.py', start: 'for one in [3, 1, 4]:\n    print(one)' }]);
  // Four text cells: two in a row, and one that closes the lesson. Only the one before the program asks for it.
  assert.deepEqual(one.cells, ['Here is a walk along a list, to run and read.', 'It printed each number on a line of its own.', 'Now you.\n\n> **Try it.** Write `total(numbers)`.', '## What you have built\nA walk, and a sum along it.']);
  assert.deepEqual(one.asks, [null, null, 'try', null]);
  assert.deepEqual(wordsWrong(one), []);
  assert.equal(one.lesson, 'Here is a walk along a list, to run and read.\n\n```file\nwalk.py\n```\n\nIt printed each number on a line of its own.\n\n<!-- cell -->\n\nNow you.\n\n> **Try it.** Write `total(numbers)`.\n\n```file\ntotal.py\n```\n\n## What you have built\nA walk, and a sum along it.');
  const [pack] = packed([partOf(EXAMPLED, 'x.md')]);
  const given = pack.parts[0].lessons[0];
  assert.deepEqual([given.examples, given.steps], [[{ id: 'w1-total--e-walk', file: 'walk.py', start: 'for one in [3, 1, 4]:\n    print(one)' }], undefined]);
  // The app reads it as a file of the lesson with a lab of its own that cannot be checked.
  const [lab] = packsOf([pack])[0].parts[0].lessons;
  assert.deepEqual(lab.steps.map((each) => [each.id, each.kind, each.example, each.tests, each.lesson === lab.lesson]), [['w1-total--e-walk', 'program', true, undefined, true]]);
});

test('an example has no checks, no id and nothing it goes on from, and is in the lesson’s language', () => {
  const head = 'workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n> **Try it.** Do.\n```python start a.py\nx = 1\n```\n```python answer\nx = 1\n```\nMore.\n';
  assert.throws(() => partOf(`${head}\`\`\`python example b.py\nx\n\`\`\`\n\`\`\`python tests\ncheck('x', 1, 1)\n\`\`\`\n`, 'x.md'), /has tests after the example b\.py: an example is run and not judged/);
  assert.throws(() => partOf(`${head}\`\`\`python example b.py\nx\n\`\`\`\n\`\`\`expect\nx\n\`\`\`\n`, 'x.md'), /has expect after the example b\.py/);
  assert.throws(() => partOf(`${head}\`\`\`python example b.py on\nx\n\`\`\`\n`, 'x.md'), /an example that says on/);
  assert.throws(() => partOf(`${head}\`\`\`js example b.js\nx\n\`\`\`\n`, 'x.md'), /has an example in js, and begins in python/);
  assert.throws(() => partOf(`${head}\`\`\`python example a.py\nx\n\`\`\`\n`, 'x.md'), /two programs called a\.py/);
  assert.throws(() => partOf('workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n```python example a.py\nx\n```\n', 'x.md'), /has no program that says the name of its file/, 'a lesson has a judged program, or at least one to begin from');
});

test('text cells may follow one another and close a lesson, each held to its own 150 words, and the one that asks is the last before its program', () => {
  const many = (n) => Array.from({ length: n }, () => 'word').join(' ');
  const lesson = (...cells) => partOf(`workspace: w | W\nproject: w1 | 1 · One\n\n# First\n${cells.join('\n\n')}\n`, 'x.md').part.lessons[0];
  const program = '```python start a.py\nx = 1\n```';
  // Two cells of a hundred words before the program, and a closing one of a hundred: none is over.
  assert.deepEqual(wordsWrong(lesson(many(100), '<!-- cell -->', `${many(100)}\n\n> **Try it.** Do.`, program, many(100))), []);
  assert.deepEqual(wordsWrong(lesson(`${many(100)}\n\n> **Try it.** Do.`, '<!-- cell -->', many(10), program)), ['text cell 2 does not end with "> **Try it.**" and one thing to do'], 'the last cell before the program is the one that asks');
  assert.deepEqual(wordsWrong(lesson(`Words.\n\n> **Try it.** Do.`, program, many(160))), ['text cell 2 has 160 words, and at most 150 are read']);
  assert.deepEqual(wordsWrong(lesson(program, 'Words after it.')), ['has no words before its first program that end with "> **Try it.**" and one thing to do']);
});

test('a shader step is judged here as on the page: by the places its expect names, refused as it begins and right with its answer', async () => {
  const text = `workspace: sh | Shaders
project: sh1 | 1 · One

# Light
Words.

> **Try it.** Light the right half.

\`\`\`glsl start light.glsl
vec3 colour(vec2 p) {
  return vec3(0.0);
}
\`\`\`
\`\`\`expect
at 0.5 0 lit: The right half should be lit.
at -0.5 0 dark
\`\`\`
\`\`\`glsl answer
vec3 colour(vec2 p) {
  return vec3(p.x > 0.0 ? 1.0 : 0.0);
}
\`\`\`

Now the left, from where you left it.

> **Then.** Light the left half instead.

\`\`\`glsl start left.glsl on
\`\`\`
\`\`\`expect
at -0.5 0 lit
at 0.5 0 dark
\`\`\`
\`\`\`glsl answer
vec3 colour(vec2 p) {
  return vec3(p.x < 0.0 ? 1.0 : 0.0);
}
\`\`\`
`;
  const [one] = partOf(text, 'light.md').part.lessons;
  assert.match(one.steps[0].start, /p\.x > 0\.0/, 'a step that goes on begins as the answer above it');
  assert.deepEqual(await shaderWrong(one), []);
  assert.deepEqual(await shaderWrong(one.steps[0]), []);
  assert.deepEqual(await shaderWrong({ ...one, start: one.answer }), ['is right as it begins']);
  assert.deepEqual(await shaderWrong({ ...one, answer: one.start }), ['its answer is not right: The right half should be lit.']);
  assert.deepEqual(await shaderWrong({ ...one, answer: undefined }), ['has checks and no answer to hold them to']);
  assert.match((await shaderWrong({ ...one, start: 'vec3 colour(vec2 p) {\n  float x = 1;\n  return vec3(x);\n}' }))[0], /^it does not compile: line 2:/);
  assert.match((await shaderWrong({ ...one, expect: ['the right is lit'] }))[0], /is no place/);
  assert.deepEqual(await shaderWrong({ file: 'look.glsl', start: 'vec3 colour(vec2 p) { return vec3(p, 0.0); }' }), [], 'one with no check need only compile');
});

test('a wrong answer that a lesson of a shader names must be drawn, and be refused', async () => {
  const of = (light) => `vec3 colour(vec2 p) {\n  return vec3(${light});\n}`;
  const one = { file: 'light.glsl', start: of('0.0'), expect: ['at 0.5 0 lit'], answer: of('p.x > 0.0 ? 1.0 : 0.0') };
  const failing = (name, light) => shaderWrong({ ...one, fails: [{ name, code: of(light) }] });
  assert.deepEqual(await failing('the-left', 'p.x < 0.0 ? 1.0 : 0.0'), []);
  assert.deepEqual(await failing('all-of-it', '1.0'), ['"all-of-it" is right, and must fail']);
  assert.match((await failing('broken', 'nothing'))[0], /^"broken" must be drawn and not be right, and it breaks: /);
});

test('a lesson in WGSL is run by a reader as it begins, with its answer and with the wrong ones it names, and the check says it was no card', () => {
  const folder = mkdtempSync(join(tmpdir(), 'wgsl-'));
  const small = (body) => `//! run main 4\n//! show out\n//! out = 4 * 0\n@group(0) @binding(0) var<storage, read_write> out: array<u32, 4>;\n@compute @workgroup_size(1)\nfn main(@builtin(global_invocation_id) id: vec3u) {\n${body}\n}`;
  const block = (head, body) => `\`\`\`${head}\n${body}\n\`\`\`\n`;
  const checked = (expect, answer, fails) => {
    const programs = [block('wgsl start small.wgsl', small('')), block('expect', expect), block('wgsl answer', small(answer)), fails ? block('wgsl fails doubled', small(fails)) : ''];
    writeFileSync(join(folder, '1.md'), `workspace: w | W\nproject: w1 | 1 · One\n\n# Small\nWords.\n\n> **Try it.** Write it.\n\n${programs.join('')}`);
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', folder], { encoding: 'utf8' });
    return { status, said: stdout + stderr };
  };
  try {
    const [squares, doubled] = ['  out[id.x] = id.x * id.x;', '  out[id.x] = id.x * 2u;'];
    const right = checked('out: 0 1 4 9', squares, doubled);
    assert.equal(right.status, 0, right.said);
    assert.match(right.said, /^The WGSL was run by a reader of it .*, and not on a card: 1 programs, 1 of them with an answer to hold\.$/m);
    assert.doesNotMatch(right.said, /not run/);

    const weak = checked('out: 0 1 4 9', squares, `${squares} // and as it should be`);
    assert.equal(weak.status, 1);
    assert.match(weak.said, /"doubled" is right, and must fail/);

    const leans = checked('out: 3 0 0 0', '  out[0] = id.x;');
    assert.equal(leans.status, 1, 'the thread that comes last leaves its number, and no card says which that is');
    assert.match(leans.said, /its answer is not right: .*order/);

    const more = checked('out: 0 1 1 1', '  out[id.x] = u32(sign(f32(id.x)));');
    assert.equal(more.status, 0, more.said);
    assert.match(more.said, /^not run here: .*line 7/m);
    assert.match(more.said, /, 1 in WGSL not run: more than its reader takes/);
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
});

test('a figure is packed whole from the course’s folder, a missing one or a diagram or simulation that cannot play is wrong, and none of them is among the words', () => {
  const at = mkdtempSync(join(tmpdir(), 'figures-'));
  try {
    mkdirSync(join(at, '1-v', 'figures'), { recursive: true });
    writeFileSync(join(at, '1-v', 'figures', 'heap.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
    const many = Array.from({ length: 140 }, () => 'word').join(' ');
    const lesson = (title, shown) => `# ${title}\n${many}\n\n${shown}\n\n> **Try it.** Do.\n\n\`\`\`python start ${title.toLowerCase()}.py\nx = 1\n\`\`\`\n`;
    writeFileSync(join(at, '1-v', '01-a.md'), `workspace: v | V\nproject: v1 | 1 · One\n\n${lesson('Shown', '![A heap, filled](figures/heap.svg)\n\n```diagram\na[One] --> b[Two] --> c[Three]\n```\n\n| n | cost |\n|---:|---:|\n| 1 | 10 |\n| 2 | 20 |\n| 3 | 30 |')}${lesson('Broken', '![Gone](figures/gone.svg)\n\n```diagram\na --> b c\n```\n\n```sim\nsimContract({ model: {} })\n```')}`);
    const [part] = partsIn([join(at, '1-v')]);
    const [shown, broken] = part.part.lessons;
    assert.deepEqual(Object.keys(shown.figures), ['figures/heap.svg']);
    assert.match(shown.figures['figures/heap.svg'], /^data:image\/svg\+xml,%3Csvg%20color%3D%22mf-figure-ink%22/);
    assert.deepEqual([wordsWrong(shown), visualsWrong(shown)], [[], []], 'a hundred and forty words, with a figure, a diagram and a table beside them');
    const said = visualsWrong(broken).join(' | ');
    assert.match(said, /its figure figures\/gone\.svg is not in the course's folder/);
    assert.match(said, /its words, diagram 1: The line "a --> b c" is not a thing or a link/);
    assert.match(said, /its words, sim 1: It says nothing of what it shows/);
    assert.match(said, /The model has no meta/);
    // The app is given the figure with the lesson, and reads it.
    const [pack] = packed([part]);
    assert.deepEqual(Object.keys(pack.parts[0].lessons[0].figures), ['figures/heap.svg']);
    assert.equal(pack.parts[0].lessons[1].figures, undefined);
    assert.deepEqual(Object.keys(packsOf([pack])[0].parts[0].lessons[0].figures), ['figures/heap.svg']);
    assert.equal(packsOf([{ ...pack, parts: [{ ...pack.parts[0], lessons: [{ ...pack.parts[0].lessons[0], figures: { 'figures/heap.svg': 'https://x.org/a.svg', '../a.svg': 'data:image/png;base64,AA' } }] }] }])[0].parts[0].lessons[0].figures, undefined, 'only a picture it came with, at its own address');
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

/** A small lesson of the factory: it calls a car faulty where one thing on it is likely enough to be a fault. */
const JUDGE = (more = '', from = '0.3') => `workspace: hall | Hall
project: hall1 | 1 · One

# Called, or not
\`\`\`hall
step: inspect.judge
data: cars good 300 faulty 100
\`\`\`
Words.

> **Try it.** Do.

\`\`\`python start judge.py
def faulty(car):
    return False


for car in HALL["cars"][:3]:
    print(car["product"], [one["what"] for one in car["seen"]])
\`\`\`
\`\`\`python tests
_called = [faulty(car) for car in _UNSEEN["cars"]]
_missed = sum(bad and not one for one, bad in zip(_called, _UNSEEN["answers"]))
_stopped = sum(one and not bad for one, bad in zip(_called, _UNSEEN["answers"]))
check("at most 40 faulty ones are missed", lambda: _missed <= 40)
check("at most 80 good ones are called", lambda: _stopped <= 80)
\`\`\`
\`\`\`python answer
def faulty(car):
    return any((one["sure"] if one["taken"] == "fault" else 1 - one["sure"]) >= ${from} for one in car["seen"])
\`\`\`
\`\`\`python answer easy-going
def faulty(car):
    return any(one["taken"] == "fault" and one["sure"] >= 0.7 for one in car["seen"])
\`\`\`
\`\`\`python fails hold-all
def faulty(car):
    return True
\`\`\`
\`\`\`python fails hold-none
def faulty(car):
    return False
\`\`\`
${more}
\`\`\`python example first.py
print(len(HALL["cars"]))
\`\`\`
`;

test('a lesson of the factory is packed with what it works on, for each of its programs, and with none of its answers', () => {
  const part = partOf(JUDGE(), 'x.md');
  const [one] = part.part.lessons;
  assert.deepEqual(one.hall, { step: 'inspect.judge', data: 'cars', good: 300, faulty: 100 });
  assert.doesNotMatch(one.lesson, /hall|inspect/, 'the fence is not among its words');
  assert.deepEqual([one.others.map(({ name }) => name), one.fails.map(({ name }) => name)], [['easy-going'], ['hold-all', 'hold-none']]);
  const [pack] = packed([part]);
  assert.doesNotMatch(JSON.stringify(pack), /easy-going|hold-all|return True/);
  const [read] = packsOf([pack])[0].parts[0].lessons;
  assert.deepEqual([read.hall, read.steps.map((each) => each.hall)], [one.hall, [one.hall]]);
  assert.deepEqual(packsOf([{ ...pack, parts: [{ ...pack.parts[0], lessons: [{ ...pack.parts[0].lessons[0], hall: { step: 'inspect.gate', data: 'calls' } }] }] }])[0].parts[0].lessons, [], 'one that works on what this app cannot make is left out');
  for (const [text, says] of [
    [JUDGE().replace('faulty 100', 'faulty 101'), /^Error: x\.md: "1 · Called, or not": its hall fence asks for 300 and 101: each is at least 1, and together they are at most 400$/],
    [JUDGE('```hall\nstep: a.b\n```'), /has two hall fences/],
    [JUDGE().replace('answer easy-going', 'answer'), /has a second answer with no name: say one after "answer"/],
    [JUDGE().replaceAll('```python', '```js').replaceAll('.py', '.js'), /has a hall fence and a program that is not in Python/],
  ]) assert.throws(() => partOf(text, 'x.md'), says);
});

test('a lesson of the factory is checked with every factory file beside its courses, and where there is none that is said plainly', () => {
  const at = mkdtempSync(join(tmpdir(), 'hall-'));
  const folder = join(at, 'courses', '1-inspect');
  const lesson = (text) => writeFileSync(join(folder, '01-judge.md'), text);
  const checked = () => {
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', folder], { encoding: 'utf8' });
    assert.equal(stderr, '');
    return { status, wrong: stdout.split('\n').filter((line) => line.startsWith('wrong: ')).map((line) => line.slice('wrong: hall1-judge: '.length)), last: stdout.trim().split('\n').at(-1) };
  };
  try {
    mkdirSync(folder, { recursive: true });
    lesson(JUDGE());
    assert.deepEqual(checked().wrong, ['has a hall fence, and was not run: there is no folder hall/ beside its courses/. Put roles.json and a factory file there']);
    mkdirSync(join(at, 'hall'));
    const file = (name, what) => writeFileSync(join(at, 'hall', name), JSON.stringify(what));
    file('one.json', largest('plain', 1));
    assert.deepEqual(checked().wrong, ['has a hall fence, and was not run: the folder hall/ beside its courses/ has no roles.json']);
    file('roles.json', ROLES);
    file('two.json', largest('wide', 3));
    const right = checked();
    assert.deepEqual([right.status, right.wrong], [0, []]);
    assert.match(right.last, /^1 lessons, with 1 examples, in 1 parts, 0 wrong\./, 'it is one lesson, in however many factories it is tried');
    // Each of its answers is tried, in each factory.
    lesson(JUDGE('', '0.01').replace('return True', 'return car["seen"][0]["sure"] > 0').replace('and one["sure"] >= 0.7', 'and one["sure"] >= 0.5'));
    const { status, wrong } = checked();
    assert.equal(status, 1);
    assert.equal(wrong.length, 4);
    for (const name of ['one.json', 'two.json']) {
      assert.ok(wrong.some((one) => one.startsWith(`with ${name}: its answer is not right: at most 80 good ones are called.`)), wrong.join('\n'));
      assert.ok(wrong.includes(`with ${name}: "hold-all" must run and not be right, and it breaks: IndexError: list index out of range`), wrong.join('\n'));
    }
    lesson(JUDGE().replace('inspect.judge', 'inspect.look'));
    assert.deepEqual(checked().wrong, ['its hall fence names the step inspect.look, and the role "inspect" has no such step: its steps are known, score, judge, gate']);
    lesson(JUDGE());
    file('two.json', { ...largest('plain', 1), makes: 12 });
    assert.deepEqual(checked().wrong, ['was not run with two.json: makes is 12: it is what the factory makes, in the plural and in plain words, such as "cars".']);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('a lesson whose step acts brings two right answers that each hand over one good result, and one that sorts two that must fail', () => {
  const at = mkdtempSync(join(tmpdir(), 'hall-'));
  const folder = join(at, 'courses', '1-inspect');
  const checked = (text) => {
    writeFileSync(join(folder, '01-judge.md'), text);
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', folder], { encoding: 'utf8' });
    assert.equal(stderr, '');
    const wrong = stdout.split('\n').filter((line) => line.startsWith('wrong: ')).map((line) => line.slice('wrong: hall1-judge: '.length));
    assert.equal(status, wrong.length ? 1 : 0);
    return wrong;
  };
  const LAST_CHECK = 'check("at most 80 good ones are called", lambda: _stopped <= 80)';
  const handing = (more = '_result(bad=sum(_UNSEEN["answers"]), missed=_missed, good=300, stopped=_stopped)') => JUDGE().replace(LAST_CHECK, `${LAST_CHECK}\n${more}`);
  /** A lesson with no more of one kind of its fences than those before it. */
  const without = (text, fence) => text.replace(new RegExp(`\`\`\`python ${fence}\\n[\\s\\S]*?\\n\`\`\`\\n`), '');
  try {
    mkdirSync(folder, { recursive: true });
    mkdirSync(join(at, 'hall'));
    const judge = (step) => writeFileSync(join(at, 'hall', 'roles.json'), JSON.stringify({ ...ROLES, inspect: { ...ROLES.inspect, steps: { ...ROLES.inspect.steps, judge: { is: 'A step.', ...step } } } }));
    judge({ does: 'calls', gives: 'sorting' });
    writeFileSync(join(at, 'hall', 'one.json'), JSON.stringify(largest('plain', 1)));
    assert.deepEqual(checked(handing()), []);
    // Each right answer is held to it, by its name.
    const both = (says) => ['its answer', 'its answer "easy-going"'].map((which) => `with one.json: ${which} is right, and hands over no good result: ${says}`).sort();
    assert.deepEqual(checked(JUDGE()), both('The check handed over no result. If your code prints very much, print less and check it again.'));
    assert.deepEqual(checked(handing('_result(bad=100, missed=_missed, good=300, stopped=_stopped)\n_result(bad=100, missed=0, good=300, stopped=0)')), both('There are 2 lines that begin with @result, and the check prints one. If your code prints one too, take it out and check it again.'));
    assert.deepEqual(checked(handing('_result(bad=99, missed=_missed, good=300, stopped=_stopped)')), both('"bad" is 99 and "good" is 300, and the lesson is judged on 100 bad and 300 good.'));
    assert.deepEqual(checked(handing('_result(bad=100, missed=101 if _stopped < 20 else _missed, good=300, stopped=_stopped)')), ['with one.json: its answer "easy-going" is right, and hands over no good result: "missed" is 101 and "bad" is 100: a part is never above its whole.']);
    // It brings enough of both.
    assert.deepEqual(checked(without(handing(), 'answer easy-going')), ['its step acts, and judge.py has 1 right answer: it needs two or more, of different trade-offs. Write another as "python answer easy-going"']);
    assert.deepEqual(checked(without(handing(), 'fails hold-none')), ['its step sorts good from bad, and judge.py has 1 answer that must fail: it needs two or more, such as "python fails hold-all" and "python fails hold-none"']);
    // A lesson of several cells is held to it in its last alone.
    const more = `Then.\n\n> **Then.** Do.\n\n\`\`\`python start more.py\nx = 1\n\`\`\`\n\`\`\`python tests\ncheck("x", x, 2)\n_result(bad=100, missed=x, good=300, stopped=4)\n\`\`\`\n\`\`\`python answer\nx = 2\n\`\`\``;
    const two = JUDGE(`\`\`\`python answer third\n${'def faulty(car):\n    return any(one["taken"] == "fault" for one in car["seen"])'}\n\`\`\`\n${more}`);
    assert.deepEqual(checked(two), ['its step acts, and more.py has 1 right answer: it needs two or more, of different trade-offs. Write another as "python answer easy-going"', 'its step sorts good from bad, and more.py has no answers that must fail: it needs two or more, such as "python fails hold-all" and "python fails hold-none"']);
    // One that only counts needs none of it.
    judge({ does: 'counts' });
    assert.deepEqual(checked(without(without(JUDGE(), 'answer easy-going'), 'fails hold-none')), []);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('a lesson leans on lessons that are there: among those checked, the app’s own or its courses, and any other id is refused', async () => {
  const at = mkdtempSync(join(tmpdir(), 'leans-'));
  const folder = join(at, 'courses', '1-w');
  const words = (ids) => `workspace: w | W\nproject: w1 | 1 · One\n\n# First\nWords.\n\n\`\`\`learn\n${ids.join('\n')}\n\`\`\`\n\n> **Try it.** Do.\n\n\`\`\`python start a.py\nx = 1\n\`\`\`\n\n# Second\nWords.\n\n> **Try it.** Do.\n\n\`\`\`python start b.py\nx = 1\n\`\`\`\n`;
  const checked = (ids) => {
    writeFileSync(join(folder, '01-a.md'), words(ids));
    const { status, stdout, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'check', folder], { encoding: 'utf8' });
    assert.equal(stderr, '');
    const wrong = stdout.split('\n').filter((line) => line.startsWith('wrong: ')).map((line) => line.slice('wrong: w1-a: '.length));
    assert.equal(status, wrong.length ? 1 : 0);
    return wrong;
  };
  try {
    mkdirSync(folder, { recursive: true });
    assert.deepEqual(checked(['w1-b', 'loop', 'talk1-tokens-py']), [], 'one beside it, one of the app’s first, and one of a course of the app');
    assert.deepEqual(checked(['talk1-nothing', 'w1-a', 'w1-b', 'w1-b', 'Talk one']), [
      'its learn fence has the line "Talk one", which is no id of a lesson: write one id a line, such as talk1-tokens-py',
      'its learn fence names talk1-nothing, and no course has a lesson of that id',
      'its learn fence names the lesson itself: name the lessons it leans on',
      'its learn fence names w1-b twice: name each lesson once',
    ]);
    // The app is given the fence with the words, and none of it is counted among them.
    const [part] = partsIn([folder]);
    assert.match(packed([part])[0].parts[0].lessons[0].lesson, /```learn\ntalk1-nothing\n/);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('the factory’s names stand in braces in a lesson’s words and in what is said once it is right, any other is refused, and the words are counted with the names of each factory in', () => {
  const roles = { ...ROLES };
  const [short, long] = [largest('plain', 1), largest('plain', 1)];
  long.words = { ...long.words, product: 'car of many long names' };
  short.words = { ...short.words, product: 'car' };
  const factories = [{ name: 'car.json', file: short }, { name: 'pipe.json', file: long }];
  const lesson = (words, done = 'Every {product}.') => partOf(JUDGE().replace('Words.', words).replace('```python answer\n', `\`\`\`done\n${done}\n\`\`\`\n\`\`\`python answer\n`), 'x.md').part.lessons[0];
  assert.deepEqual(namesWrong(lesson('Words of a {product}, at {inspect} and {inspect.judge}, by the {arm.at}, and `{code}`.'), roles, factories), []);
  const wrong = namesWrong(lesson('A {car}.', 'It has {wheels}.'), roles, factories);
  assert.equal(wrong.length, 2);
  assert.match(wrong[0], /^its words has \{car\}, which is no name of a factory: braces hold one of product, products, .+inspect\.judge.+\. Code with braces goes in backticks$/);
  assert.match(wrong[1], /^what is said once judge\.py is right has \{wheels\}, which is no name/);
  assert.match(namesWrong({ ...lesson('Words.'), title: '1 · A {product}' }, roles, factories)[0], /^its title has braces/);
  // Forty of them are forty words in one factory, and two hundred in the other.
  assert.deepEqual(namesWrong(lesson(Array.from({ length: 40 }, () => '{product}').join(' ')), roles, factories), ['with pipe.json: 203 words, and at most 150 are read']);
});

test('the build carries the factory of a package beside the app, its roles and the one that ships, and without a package the index is as it always was', () => {
  const at = mkdtempSync(join(tmpdir(), 'package-'));
  const part = (folder, id) => (mkdirSync(folder, { recursive: true }), writeFileSync(join(folder, '01-a.md'), `workspace: ${id} | ${id}\nproject: ${id}1 | 1 · One\n\n# First\n> **Try it.** Do.\n\n\`\`\`python start a.py\nx = 1\n\`\`\`\n`));
  const pack = (...apart) => {
    const { status, stderr } = spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'pack', join(at, 'app', 'index.json'), join(at, 'ours'), '--apart', ...apart], { encoding: 'utf8' });
    assert.equal(status, 0, stderr);
    return { said: stderr.split('\n').filter(Boolean), index: JSON.parse(readFileSync(join(at, 'app', 'index.json'), 'utf8')) };
  };
  const [one, other] = ['works', 'more'].map((name) => join(at, `moonforge-${name}`));
  const file = (from, name, what) => writeFileSync(join(from, 'hall', name), typeof what === 'string' ? what : JSON.stringify(what));
  try {
    part(join(at, 'ours', '1-own'), 'own');
    part(join(one, 'courses', '1-a'), 'aa');
    part(join(other, 'courses', '1-b'), 'bb');
    assert.deepEqual(Object.keys(pack().index), ['courses', 'stands']);
    const before = pack(join(one, 'courses'));
    assert.deepEqual([Object.keys(before.index), before.said], [['courses', 'stands'], []], 'a package with no hall/ brings its courses alone');
    // One that is not whole is said, and left out: the courses are packed all the same.
    mkdirSync(join(one, 'hall'));
    file(one, 'roles.json', ROLES);
    let { index, said } = pack(join(one, 'courses'));
    assert.deepEqual([index, said], [before.index, ['courses: the factory of moonforge-works is left out: there is no car.json in it']]);
    file(one, 'car.json', { ...largest('plain', 1), makes: 12 });
    ({ index, said } = pack(join(one, 'courses')));
    assert.deepEqual([index, said.length], [before.index, 1]);
    assert.match(said[0], /^courses: the factory of moonforge-works is left out: car\.json: makes is 12/);
    const text = JSON.stringify(largest('plain', 1), null, 2);
    file(one, 'car.json', text);
    file(one, 'pipe.json', largest('wide', 3));
    ({ index, said } = pack(join(one, 'courses')));
    assert.deepEqual([index, said], [{ ...before.index, hall: { roles: ROLES, ships: { id: 'car', text } } }, []], 'the other factory file is for the check alone');
    assert.equal(broughtOf(index.hall).ships.file.name, largest('plain', 1).name, 'and the app takes it as it is');
    // Of two packages that bring one, the first is taken.
    mkdirSync(join(other, 'hall'));
    ({ index, said } = pack(join(one, 'courses'), join(other, 'courses')));
    assert.equal(index.hall.ships.text, text);
    assert.deepEqual(said, ['courses: the factory of moonforge-more is left out: an earlier package has brought one already.']);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('two packages that give one workspace two names are refused, both named, with what to do; with an id each they are two workspaces', () => {
  const at = mkdtempSync(join(tmpdir(), 'two-'));
  const write = (name, course, head) => {
    const folder = join(at, name, 'courses', '1-a');
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(folder, '01-a.md'), `workspace: ${course}\n${head}project: ${course.split(' ')[0]}1 | 1 · One\n\n# First\n> **Try it.** Do.\n\n\`\`\`python start a.py\nx = 1\n\`\`\`\n`);
    return join(at, name, 'courses');
  };
  const into = join(at, 'app', 'index.json');
  const pack = (...apart) => spawnSync(process.execPath, [join(import.meta.dirname, 'courses.mjs'), 'pack', into, join(at, 'ours'), '--apart', ...apart], { encoding: 'utf8' });
  try {
    const belts = write('moonforge-belts', 'works | Belts and works', '');
    const { status, stderr } = pack(belts, write('moonforge-works', 'orders | 1 · Orders', 'in: works | Works\n'));
    assert.deepEqual([status, stderr.trim().split('\n')], [1, ['courses: moonforge-belts and moonforge-works both give the workspace id works, the first with the name "Belts and works" and the second with the name "Works". One id is one workspace: give the one that people do not have yet another id, in the line "in: id | Name" of each of its files, or write the same name in both.']]);
    assert.equal(existsSync(into), false, 'and nothing is packed');
    // One name in both is one workspace that two packages share; two ids are two.
    const spaces = () => packsOf(JSON.parse(readFileSync(into, 'utf8')).courses).map((one) => [one.name, one.in]);
    assert.equal(pack(belts, write('moonforge-works', 'orders | 1 · Orders', 'in: works | Belts and works\n')).status, 0);
    assert.deepEqual(spaces(), [['Belts and works', { id: 'works', name: 'Belts and works' }], ['1 · Orders', { id: 'works', name: 'Belts and works' }]]);
    assert.equal(pack(belts, write('moonforge-works', 'orders | 1 · Orders', 'in: hall | Works\n')).status, 0);
    assert.deepEqual(spaces(), [['Belts and works', { id: 'works', name: 'Belts and works' }], ['1 · Orders', { id: 'hall', name: 'Works' }]]);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});

test('an SVG figure is packed once for every look, its root’s colour the ink the page fills in, and one that fixed its own is warned of and drawn in the look’s', () => {
  const at = mkdtempSync(join(tmpdir(), 'ink-'));
  try {
    mkdirSync(join(at, '1-v', 'figures'), { recursive: true });
    writeFileSync(join(at, '1-v', 'figures', 'bare.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text fill="currentColor">x – y</text></svg>');
    writeFileSync(join(at, '1-v', 'figures', 'fixed.svg'), '<svg xmlns="http://www.w3.org/2000/svg" color="#8b96b9"><path stroke="currentColor"/></svg>');
    writeFileSync(join(at, '1-v', 'figures', 'dots.png'), Buffer.from([137, 80, 78, 71]));
    writeFileSync(join(at, '1-v', '01-a.md'), 'workspace: v | V\nproject: v1 | 1 · One\n\n# Shown\nWords.\n\n![Bare](figures/bare.svg)\n\n![Fixed](figures/fixed.svg)\n\n![Dots](figures/dots.png)\n\n> **Try it.** Do.\n\n```python start a.py\nx = 1\n```\n');
    const [one] = partsIn([join(at, '1-v')])[0].part.lessons;
    const { 'figures/bare.svg': bare, 'figures/fixed.svg': fixed, 'figures/dots.png': dots } = one.figures;
    const drawn = (address, ink) => decodeURIComponent(inked(address, ink).slice('data:image/svg+xml,'.length));
    // One address, and the page puts each look's ink in it: the bare currentColor follows the root.
    assert.equal(drawn(bare, INK.dark), '<svg color="#e7ecfb" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text fill="currentColor">x – y</text></svg>');
    assert.equal(drawn(bare, INK.light), '<svg color="#1d2333" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text fill="currentColor">x – y</text></svg>');
    assert.equal(drawn(fixed, 'rgb(1, 2, 3)'), '<svg color="rgb(1, 2, 3)" xmlns="http://www.w3.org/2000/svg"><path stroke="currentColor"/></svg>', 'the colour it fixed gives way to the look’s');
    assert.deepEqual(one.warned, ['its figure figures/fixed.svg sets color="#8b96b9" on its root, which no look can reach: it is drawn in the look\'s ink instead. Leave the root\'s colour unsaid, and draw in currentColor']);
    assert.equal(visualsWrong(one).length, 0, 'a warning, not a fault');
    assert.equal(dots, 'data:image/png;base64,iVBORw==', 'a picture that is no SVG is given whole, as it is');
    // The app takes the address as it is packed, and nothing else.
    const [pack] = packed(partsIn([join(at, '1-v')]));
    assert.deepEqual(Object.keys(packsOf([pack])[0].parts[0].lessons[0].figures), ['figures/bare.svg', 'figures/fixed.svg', 'figures/dots.png']);
  } finally {
    rmSync(at, { recursive: true, force: true });
  }
});
