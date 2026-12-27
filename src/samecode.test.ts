// When two versions of a step's code are the same code: a learner's done mark is kept where they are, and goes where they are not.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sameCode } from './samecode.ts';
import type { Code } from './tree.ts';

/** Whether two texts of one file are the same code; what is no program is said by its kind. */
const same = (file: string, one: string, other: string, kind: Code = 'program'): boolean => {
  const [there, back] = [sameCode({ kind, file, code: one }, { kind, file, code: other }), sameCode({ kind, file, code: other }, { kind, file, code: one })];
  assert.equal(there, back, 'it is the same asked either way');
  return there;
};
type Case = readonly [what: string, one: string, other: string];
const all = (file: string, expected: boolean, cases: readonly Case[], kind: Code = 'program') => {
  for (const [what, one, other] of cases) assert.equal(same(file, one, other, kind), expected, `${file}: ${what}`);
};

test('Python: another comment, a comment more, an empty line more and a space at a line’s end are the same code', () => {
  const code = 'def read(order):\n    # what it says\n    return order["n"]  # a number\n\nprint(read({"n": 3}))\n';
  all('a.py', true, [
    ['another comment', code, code.replace('what it says', 'what it asks for, in words')],
    ['another comment after code', code, code.replace('a number', 'how many')],
    ['a comment more', code, `# First of all.\n${code}`],
    ['a comment more after code', code, code.replace('order):', 'order):  # one of them')],
    ['a comment less', code, code.replace('    # what it says\n', '')],
    ['a comment at another place in its line', code, code.replace('    # what', '# what')],
    ['an empty line more', code, code.replace('\n\n', '\n\n\n')],
    ['no line at the end', code, code.trimEnd()],
    ['spaces at a line’s end', code, code.replace('order):', 'order):   ')],
    ['lines that end as on another system', code, code.replaceAll('\n', '\r\n')],
    ['a comment with a quote in it', code, code.replace('what it says', "what it doesn't say")],
    ['nothing but comments', '# Write it here.', '# Write your own here.\n'],
    ['a comment beside a text with a # in it', 'print("a # b")  # one', 'print("a # b")  # two'],
    ['a comment beside a text with a value put in', 'print(f"{a[\'n\']:>{w}} {{}}")  # one', 'print(f"{a[\'n\']:>{w}} {{}}")  # two'],
    ['a comment beside a text between three quotes', 'ASK = """\n# Rules\nit\'s 3\n"""\n# one\nprint(ASK)', 'ASK = """\n# Rules\nit\'s 3\n"""\n# two\nprint(ASK)'],
  ]);
});

test('Python: another number, name, indent or text is another code, and so is anything that changed between three quotes', () => {
  const ask = 'ASK = """You read orders.\n# Rules\n- one\n\n- two\n"""\nprint(ASK)';
  all('a.py', false, [
    ['another number', 'n = 3  # three', 'n = 4  # three'],
    ['another name', 'n = 3', 'm = 3'],
    ['another indent', 'for n in a:\n    b(n)\n    c()', 'for n in a:\n    b(n)\nc()'],
    ['a # in a text', 'print("a # b")', 'print("a # c")'],
    ['a # in a text after a quote that is written with a \\', 'print("a \\" # b")', 'print("a \\" # c")'],
    ['a # line between three quotes', ask, ask.replace('# Rules', '# The rules')],
    ['a # line more between three quotes', ask, ask.replace('- one', '# One\n- one')],
    ['an empty line less between three quotes', ask, ask.replace('\n\n', '\n')],
    ['a space at a line’s end between three quotes', ask, ask.replace('- one', '- one ')],
    ['a # line between three single quotes', "a = '''\n# b\n'''", "a = '''\n# c\n'''"],
    ['a line of code made a comment', 'a()\nb()', 'a()\n# b()'],
    ['two lines joined', 'a = 1\nb = 2', 'a = 1 b = 2'],
  ]);
});

test('Python: where the end of a text is not certain, only the same letters are the same', () => {
  all('a.py', false, [
    ['a quote that never ends', 'a = "b  # one', 'a = "b  # two'],
    ['three quotes that never end', 'a = """b\n# one', 'a = """b\n# two'],
    ['a text whose value has its own quote in it', 'a = f"{d["#"]}"', 'a = f"{d["#x"]}"'],
    ['the same after a brace in a quote', 'a = f"{d[\'}\'] + e["#"]}"', 'a = f"{d[\'}\'] + e["#x"]}"'],
    ['the same after a \\', 'a = f"\\{d["#"]}"', 'a = f"\\{d["#x"]}"'],
  ]);
  assert.ok(same('a.py', 'a = "b  # one', 'a = "b  # one'));
});

test('JavaScript: a comment is told from a regular expression, a division and a text that has // in it', () => {
  all('a.js', true, [
    ['another comment', 'let a = 1; // one\n/* two\n   lines */\nb();', 'let a = 1; // 1\n/* three\n   more\n   lines */\nb();'],
    ['a comment inside a line more', 'f(a, b);', 'f(a /* how many */, b);'],
    ['a comment between two words more', 'let a = b + c;', 'let a = b /* the first */ + c;'],
    ['a comment after an address', 'get("http://a.example"); // one', 'get("http://a.example"); // two'],
    ['a comment after a division', 'let a = (b + c) / 2; // half', 'let a = (b + c) / 2; // the half'],
    ['a comment after a regular expression with a quote in it', 'a = b.replace(/["/]/g, ""); // one', 'a = b.replace(/["/]/g, ""); // two'],
    ['a comment after one that an if asks before', "if (a) /'/.test(b); // one", "if (a) /'/.test(b); // two"],
    ['a comment beside a text with values in it', 'a = `${b} // ${c({ d: 1 })}`; // one', 'a = `${b} // ${c({ d: 1 })}`; // two'],
  ]);
  all('a.js', false, [
    ['a // in a text', 'get("http://a.example");', 'get("http://b.example");'],
    ['a // in a regular expression', 'a = b.split(/[//]x/);', 'a = b.split(/[//]y/);'],
    ['a quote in a regular expression, and a text after it', 'a = b.split(/"/); c = "// d";', 'a = b.split(/"/); c = "// e";'],
    ['a // between backquotes', 'a = `b\n// c`;', 'a = `b\n// d`;'],
    ['a text between backquotes in another', 'a = `${b(`// c`)}`;', 'a = `${b(`// d`)}`;'],
    ['a / that may be either, before a quote', "a++ / b; c = '// d'", "a++ / b; c = '// e'"],
    ['a comment that parted two lines', 'return /*\n*/ a;', 'return a;'],
    ['a comment that parted two signs', 'a + /* b */+c;', 'a ++c;'],
  ]);
});

test('C and those written like it: comments of both kinds, and what is not certain', () => {
  for (const file of ['a.c', 'a.cpp', 'a.go', 'a.rs', 'a.wgsl']) {
    all(file, true, [
      ['another comment', 'int a = 3; // three\n/* so */\nb();', 'int a = 3; // 3\n\n/* and so on */\nb();'],
      ['a comment more in a line', 'f(a, b);', 'f(a, /* how many */ b);'],
    ]);
    all(file, false, [
      ['another number', 'int a = 3; // three', 'int a = 4; // three'],
      ['a comment that parted two words', 'int/**/a;', 'inta;'],
      ['a comment that never ends', 'a(); /* one', 'a(); /* two'],
      ['a comment in a comment', 'a(); /* /* one */ b */', 'a(); /* /* two */ b */'],
      ['a comment that may go on into the next line', 'a(); // one \\\nb();', 'a(); // two \\\nb();'],
    ]);
  }
  all('a.cpp', false, [
    ['a // in a text', 'puts("// a");', 'puts("// b");'],
    ['a raw text', 'a = R"(" // b)";', 'a = R"(" // c)";'],
    ['a \' in a number', "a = 1'000; b = '\"'; // c", "a = 1'000; b = '\"'; // d"],
    ['an empty line that ends a macro', '#define A \\\n\nb', '#define A \\\nb'],
    ['where a comment stands in a macro', '#define A/**/(b) c', '#define A(b) c'],
  ]);
  assert.ok(same('a.cpp', "a = '\"'; // one", "a = '\"'; // two"));
  assert.ok(same('a.rs', "fn a<'b>(c: &'b str) {} // one", "fn a<'b>(c: &'b str) {} // two"), 'a lifetime is no text');
  assert.ok(!same('a.rs', "let a: &'static str = \"it's // b\";", "let a: &'static str = \"it's // c\";"));
  assert.ok(!same('a.go', 'a := `b\n// c`', 'a := `b\n// d`'));
});

test('assembly, a shader and a recipe: each by its own comments, a colour of a recipe being none', () => {
  all('a.s', true, [['another comment', 'li t0, 5 # five\n// so', 'li t0, 5 // 5\n']], 'assembly');
  all('a.s', false, [['another number', 'li t0, 5 # five', 'li t0, 6 # five']], 'assembly');
  all('a.glsl', true, [['another comment', 'float a = 1.0; // one\n/* so\n */', 'float a = 1.0; /* 1 */']], 'shader');
  all('a.glsl', false, [['a comment over two lines that has // in it', '/* a\n// b */ c();', '/* a\n// b */ d();']], 'shader');
  all('a.rf', true, [['another comment', 'fill colour=#aabbcc # red', '# Fill it.\nfill colour=#aabbcc']], 'recipe');
  all('a.rf', false, [
    ['another colour', 'fill colour=#aabbcc # red', 'fill colour=#aabbcd # red'],
    ['another colour with a space before it', 'fill #aabbcc', 'fill #aabbcd'],
  ], 'recipe');
});

test('what stable.py begins with is the same code with the line that says what -0.0 is and without it, so whoever had it right keeps their mark', () => {
  const lesson = readFileSync(new URL('../courses/26-probml/04-loss.md', import.meta.url), 'utf8');
  const now = /^```python start stable\.py[^\n]*\n([\s\S]*?)^```/m.exec(lesson)![1]!;
  const before = now.replace(/^# [^\n]*-0\.0[^\n]*\n(?=print\('sure and right:')/m, '');
  assert.notEqual(now, before);
  assert.ok(same('stable.py', before, now));
});

test('in a language that is not known, or where the language is another, only the same letters are the same', () => {
  assert.ok(!same('a.zig', '// one', '// two'));
  assert.ok(same('a.zig', '// one', '// one'));
  assert.ok(!sameCode({ kind: 'program', file: 'a.py', code: 'a # b' }, { kind: 'program', file: 'a.js', code: 'a' }));
});
