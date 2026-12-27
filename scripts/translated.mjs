// node scripts/translated.mjs [--only <words>]   holds the translator of runners/c to a compiler, on every CUDA lesson there is
//
// Each program of each lesson, as it begins and with its answer, is run twice: by the translator, with one fixed chance, and by what
// stands in for a card today (courses/stands/cu.head), built with g++ as the check of the courses builds it. What the two print is held
// line beside line, and each line that differs is said. What each printed is kept in dist/translated/<lesson>--<file>--start.page.txt and
// .stand.txt, and so on, so that it can be looked at. Two programs of its own are held to the compiler too: cu2-heat as a learner finishes it
// from its start, for its 20 frames, and C's own numbers and printf (NUMBERS below).
//
// Where chance has a part in what is printed, or a clock, CHANCE says of which program, why, and what of it is held to the compiler instead.
// What this does not show is what a real card prints: the stand-in is ours too, so a mistake about CUDA could be in both.
//
// It exits with 0 where every line is the same, with 1 where one differs, and with 2 where there is no g++: then what the translator prints
// is written all the same, and nothing was compared.

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from '../runners/c/node.mjs';
import { stoodIn } from '../src/program.ts';
import { partsIn, standsIn } from './courses.mjs';

const ROOT = join(import.meta.dirname, '..');
const COURSES = join(ROOT, 'courses');
/** The one chance every program is run with here. */
export const FIXED = 20261226;

/** Every program of every lesson in CUDA, as the courses' own reader gives them, with the lesson it is of. */
export function programs(ending = 'cu') {
  return partsIn(readdirSync(COURSES).map((one) => join(COURSES, one)))
    .flatMap(({ part }) => part.lessons)
    .flatMap((one) => [one, ...(one.steps ?? []), ...(one.examples ?? [])].map((each) => ({ ...each, id: `${one.id}/${each.file}`, lesson: one.id })))
    .filter((one) => one.file?.endsWith(`.${ending}`));
}

const numbers = (text) => text.replace(/-?\d+(\.\d+)?(e[-+]\d+)?/g, 'N');
/** What of a program's lines is held to the compiler, where chance or a clock has a part in them: `lines` makes the two alike where they
 *  should be, and `near` says how far a number may be from the other's, as a part of it. */
export const CHANCE = {
  'cu1-hello/hello.cu': { why: 'the blocks print in whatever order they come', what: 'the lines, in the order of their letters', lines: (all) => [...all].sort() },
  'cu1-hello/count.cu': { why: 'the blocks print in whatever order they come', what: 'the lines, in the order of their letters', lines: (all) => [...all].sort() },
  'cu2-race/race.cu start': { why: 'how many adds are lost is chance', what: 'the line without its first number', lines: (all) => all.map((one) => one.replace(/^\d+/, 'N')) },
  'cu2-race/tickets.cu start': { why: 'how many tickets are handed out twice is chance', what: 'the line without its numbers', lines: (all) => all.map(numbers) },
  'cu3-keep/ticketkeep.cu answer': { why: 'who takes the first ticket is chance', what: 'the line up to its last comma', lines: (all) => all.map((one) => one.replace(/, in (their|another) order$/, '')) },
  'cu3-learn/learn.cu start': { why: 'floats are added up in whatever order the threads come, and each order rounds in its own way', what: 'every number, to one part in 10,000', near: 1e-4 },
  'cu3-learn/early.cu start': { why: 'floats are added up in whatever order the threads come, and each order rounds in its own way', what: 'every number, to one part in 10,000', near: 1e-4 },
  'cu3-learn/early.cu answer': { why: 'floats are added up in whatever order the threads come, and the last step may fall one sooner or later', what: 'every number, to one in 50', near: 0.02 },
  'paper2-product/product.cu': { why: 'it shows the times it took', what: 'every line, less the times', lines: (all) => all.map((one) => one.replace(/[\d.]+ ms$/, 'N ms')) },
};
export const chanceOf = (id, which) => CHANCE[`${id} ${which}`] ?? CHANCE[id] ?? null;

/** A line with `-nan` as `nan`. C++ leaves open which sign comes of 0 divided by 0, JavaScript does not tell the two apart, and the sign says
 *  nothing to a learner. So the two count as the same, by this rule alone: a number beside a nan still differs. */
const unsigned = (line) => line?.replace(/(?<!\w)-nan\b/g, 'nan');
/** Where the two differ, each in a sentence. A number that is `near` enough counts as the same. */
export function differ(page, stand, how) {
  const [a, b] = [page, stand].map((text) => (how?.lines ?? ((all) => all))(text.replace(/\n$/, '').split('\n')));
  const alike = (...both) => {
    const [one, other] = both.map(unsigned);
    if (one === other) return true;
    if (!how?.near || one === undefined || other === undefined || numbers(one) !== numbers(other)) return false;
    const [x, y] = [one, other].map((line) => (line.match(/-?\d+(\.\d+)?(e[-+]\d+)?/g) ?? []).map(Number));
    return x.every((n, i) => Math.abs(n - y[i]) <= how.near * Math.max(Math.abs(n), Math.abs(y[i])));
  };
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => i)
    .filter((i) => !alike(a[i], b[i]))
    .map((i) => `line ${i + 1}: the translator says “${a[i] ?? '(nothing)'}”, and the compiler “${b[i] ?? '(nothing)'}”`);
}

/** The heat lesson as a learner finishes it from its start, which draws its twenty frames; its answer draws none. */
export function heatFrames(all = programs()) {
  const { start } = all.find((one) => one.id === 'cu2-heat/heat.cu');
  return start.replace(/to\[i\] = from\[i\]; {5,}.*/, 'to[i] = (from[i - 1] + from[i + 1] + from[i - N] + from[i + N]) / 4;').replace(/\/\/ now the new one.*/, 'std::swap(a, b);');
}

/** C's own numbers, and printf's own way of writing them. It leans on nothing that C++ leaves open. */
export const NUMBERS = `#include <cstdio>
#include <cstdlib>
#include <cmath>
struct mixed { char a; int b; char c; double d; short e; };
int main() {
  unsigned int u = 4000000000u;
  int seven = 7, minus = -7;
  printf("%u %u %u %u\\n", u + u, u * 3u, 0u - 1u, u / 7u);
  printf("%d %d %d %d\\n", minus / 2, minus % 2, seven / -2, seven % -2);
  printf("%d %d\\n", (int)u, (unsigned char)300);
  printf("%d %d\\n", minus < 1u, minus < 1);
  unsigned char byte = 250;
  byte += 10;
  signed char small = (signed char)200;
  printf("%d %d %d\\n", byte, small, byte - 5);
  long far = 3000000000;
  printf("%ld %ld %ld\\n", far * 1000, -far / 7, -far % 7);
  printf("%d\\n", (int)far);
  float third = 1.0f / 3, sum = 0;
  for (int i = 0; i < 1000000; i++) sum += 0.1f;
  printf("%.10f %.10f %.3f\\n", third, 1.0 / 3, sum);
  printf("%.9f %.9f\\n", 0.1f * 3, 0.1f * 3.0);
  float large = 16777216;
  printf("%.0f %.0f\\n", large + 1, large + 2);
  printf("%.0f %.0f %.0f %.0f %.0f\\n", 0.5, 1.5, 2.5, 12.5, -2.5);
  printf("%.1f %.1f %.2f %.2f\\n", 0.25, 0.35, 1.005, 2.675);
  printf("[%5d] [%-5d] [%05d] [%+d] [% d] [%.3d]\\n", 42, 42, 42, 42, 42, 7);
  printf("[%8.3f] [%-8.2f] [%08.2f] [%f]\\n", 3.14159, 3.14159, -3.14159, 1e10);
  printf("%.0f %.1f\\n", 1e22, 123456789012345680.0);
  printf("[%s] [%6s] [%-6s] [%.2s] %c%%\\n", "word", "word", "word", "word", 'x');
  printf("%zu %zu %zu\\n", sizeof(struct mixed), sizeof(int *), sizeof(long));
  printf("%d %d %d\\n", (int)3.99, (int)-3.99, (int)1e3f);
  double nothing = 0;
  printf("%.1f %.1f %d\\n", 1 / nothing, -1 / nothing, seven == 7.0f);
  int *row = (int *)malloc(4 * sizeof(int)), *walks = row;
  for (int i = 0; i < 4; i++) *walks++ = i * i;
  printf("%d %d %d %ld\\n", row[3], *(row + 2), walks[-1], (long)(walks - row));
  printf("%g %g %g %g %g %g %g\\n", 0.0001, 0.00001, 123456.0, 1234567.0, 0.5, 100000.0, 2.0f / 3);
  printf("%g %g %g %.3g %.10g %g\\n", 999999.5, 1e100, 0.0, 2.5e-7, 1.0 / 3, -12.0);
  printf("%e %.2e %.0e %e\\n", 12345.678, 9.995, 2.5, 0.0);
  printf("%x %X %d %d %d\\n", 255, 48879u, 5 << 3, -9 >> 1, 12 ^ 5);
  printf("%.7f %.15f %.1f %.1f\\n", sqrtf(2.0f), sqrt(2.0), floor(-2.5), ceil(2.1));
  printf("%d %d %d\\n", seven > 3 ? 1 : 2, !seven, ~seven);
  puts("the end");
}
`;

/** What a program prints where it is built with g++ behind the stand-in. */
function compiled(code, file, stand) {
  const folder = mkdtempSync(join(tmpdir(), 'translated-'));
  try {
    writeFileSync(join(folder, 'main.cpp'), stoodIn(code, file, stand));
    const built = spawnSync('g++', ['-O2', '-o', 'main', 'main.cpp'], { cwd: folder, encoding: 'utf8' });
    // Not there, or not to be started here.
    if (built.error) return null;
    if (built.status !== 0) return { output: '', exit: 1, errors: `It could not be built: ${built.stderr.split('\n').find((line) => /error/.test(line)) ?? built.error?.message ?? 'g++ says no more'}` };
    const { stdout, stderr, status } = spawnSync(join(folder, 'main'), [], { cwd: folder, encoding: 'utf8', timeout: 60_000, maxBuffer: 1 << 26 });
    return { output: stdout, errors: stderr, exit: status };
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

function main(args) {
  const at = args.indexOf('--only'), only = at < 0 ? '' : args[at + 1];
  const into = join(ROOT, 'dist', 'translated');
  mkdirSync(into, { recursive: true });
  const all = programs(), stand = standsIn([COURSES]).cu;
  const each = [
    ...all.flatMap(({ id, file, start, answer }) => [{ id, file, which: 'start', code: start }, ...(answer ? [{ id, file, which: 'answer', code: answer }] : [])]),
    { id: 'cu2-heat/frames.cu', file: 'frames.cu', which: 'finished', code: heatFrames(all) },
    { id: 'numbers/numbers.cu', file: 'numbers.cu', which: 'whole', code: NUMBERS },
  ].filter((one) => one.id.includes(only));
  let [differs, compared, compiler] = [0, 0, true];
  for (const { id, file, which, code } of each) {
    const how = chanceOf(id, which), name = `${id.replace('/', '--').replace(/\.cu$/, '')}--${which}`, called = `${id} ${which}`;
    const page = run(code, { chance: FIXED, file, seconds: 60 });
    const kept = ({ output, errors, exit }) => `${output}${errors && `${output && !output.endsWith('\n') ? '\n' : ''}${errors.trimEnd()}\n`}(it ended with ${exit})\n`;
    writeFileSync(join(into, `${name}.page.txt`), kept(page));
    const other = compiler ? compiled(code, file, stand) : null;
    if (!other) {
      compiler = false;
      console.log(`${called}: the translator printed ${page.output.split('\n').length - 1} lines, and was held to nothing`);
      continue;
    }
    writeFileSync(join(into, `${name}.stand.txt`), kept(other));
    compared++;
    const wrong = differ(kept(page), kept(other), how);
    if (wrong.length) differs++;
    console.log(`${called}: ${wrong.length ? `${wrong.length} lines differ` : 'the same'}${how ? `. Compared: ${how.what}, for ${how.why}` : ''}`);
    for (const one of wrong.slice(0, 20)) console.log(`  ${one}`);
    if (wrong.length > 20) console.log(`  and ${wrong.length - 20} more: see dist/translated/${name}.*.txt`);
  }
  if (!compiler) console.log(`Not run: there is no g++ here, so nothing was compared. What the translator printed for ${each.length} programs is in dist/translated/.`);
  else console.log(`${compared} programs compared, of ${new Set(all.map((one) => one.lesson)).size} lessons: ${differs ? `${differs} differ` : 'every line is the same'}.`);
  process.exitCode = !compiler ? 2 : differs ? 1 : 0;
}

if (process.argv[1] === import.meta.filename) main(process.argv.slice(2));
