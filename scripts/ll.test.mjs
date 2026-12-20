// The interpreter of LLVM's language (courses/stands/ll.head) on harder programs than the lessons', and on mistakes: each says its line and
// what is wrong.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const part = (name) => readFileSync(new URL(`../courses/stands/ll.${name}`, import.meta.url), 'utf8');
const [head, foot] = [part('head').trimEnd(), part('foot')];
const run = (code) => {
  const { stdout, stderr } = spawnSync('python3', ['-'], { input: `${head}\n${code}\n${foot}`, encoding: 'utf8' });
  const lines = stdout.split('\n');
  return { out: lines.filter((one) => !one.startsWith('@step')).join('\n').trim(), err: stderr.trim(), steps: lines.filter((one) => one.startsWith('@step')) };
};
const is = (what, got, want) => test(what, () => (want instanceof RegExp ? assert.match(got, want) : assert.equal(got, want)));
const f = (body, run_ = 'f(5)') => `; run ${run_}\ndefine i32 @f(i32 %x) {\n${body}\n}`;
is('words, a table of numbers and printf', run(`@hi = private unnamed_addr constant [8 x i8] c"n = %d\\0A\\00", align 1\n@t = global [3 x i32] [i32 4, i32 5, i32 6]\ndeclare i32 @printf(ptr, ...)\ndefine i32 @main() {\n  %p = getelementptr inbounds [3 x i32], ptr @t, i64 0, i64 2\n  %v = load i32, ptr %p, align 4\n  %c = call i32 (ptr, ...) @printf(ptr @hi, i32 %v)\n  ret i32 0\n}`).out,'n = 6\nmain gives 0');
is('numbers with a point', run(`; run half(3)\ndefine double @half(i32 %n) {\n  %d = sitofp i32 %n to double\n  %h = fmul double %d, 0.5\n  ret double %h\n}`).out,'half(3) = 1.5');
is('i8 goes round', run(`; run f(5)\ndefine i32 @f(i32 %x) {\n  %a = trunc i32 200 to i8\n  %b = sext i8 %a to i32\n  ret i32 %b\n}`).out,'f(5) = -56');
is('dividing goes towards 0', run(f('  %a = sdiv i32 -7, 2\n  %b = srem i32 -7, 2\n  %c = mul i32 %a, 10\n  %d = add i32 %c, %b\n  ret i32 %d')).out,'f(5) = -31');
is('two phis change places at once', run(`; run fib(10)\ndefine i32 @fib(i32 %n) {\nentry:\n  br label %l\nl:\n  %a = phi i32 [ 0, %entry ], [ %b, %l ]\n  %b = phi i32 [ 1, %entry ], [ %s, %l ]\n  %i = phi i32 [ 0, %entry ], [ %j, %l ]\n  %s = add nsw i32 %a, %b\n  %j = add nuw nsw i32 %i, 1\n  %m = icmp ult i32 %j, %n\n  br i1 %m, label %l, label %d\nd:\n  ret i32 %b\n}`).out,'fib(10) = 55');
is('a name twice', run(f('  %a = add i32 %x, 1\n  %a = add i32 %a, 1\n  ret i32 %a')).err,/^line 4: %a is given a value a second time \(first on line 3\)/);
is('a name never made', run(f('  ret i32 %y')).err,/^line 3: %y is never given a value/);
is('a block that does not end', run(f('  %a = add i32 %x, 1')).err,/^line 3: the block entry does not end with br or ret/);
is('a label that is not there', run(f('  br label %z')).err,/^line 3: there is no block called z/);
is('the wrong type', run(f('  %a = icmp eq i32 %x, 1\n  ret i32 %a')).err,/^line 4: %a is i1, and here it is said to be i32/);
is('past the end of a list', run(`; run f([1, 2], 2)\ndefine i32 @f(ptr %p, i32 %k) {\n  %a = getelementptr i32, ptr %p, i32 %k\n  %v = load i32, ptr %a\n  ret i32 %v\n}`).err,/^line 4: it reads outside of its memory, just beside/);
is('a loop without end', run(f('entry:\n  br label %l\nl:\n  br label %l')).err,/never ends\?/);
is('calls without end', run(f('  %a = call i32 @f(i32 %x)\n  ret i32 %a')).err,/calls itself without end/);
is('nothing to run', run('define i32 @g(i32 %x) {\n  ret i32 %x\n}').err,/There is nothing to run/);
is('dividing by nothing', run(f('  %a = sdiv i32 %x, 0\n  ret i32 %a')).err,/^line 3: it divides by 0/);
is('a word it does not know', run(f('  %a = frob i32 %x, 0\n  ret i32 %a')).err,/"frob" is nothing this interpreter knows/);
is('a step says the line and the values', run(f('  %a = add i32 %x, 1\n  ret i32 %a')).steps[0],'@step 3 {"%x": "5", "%a": "6"} ');
