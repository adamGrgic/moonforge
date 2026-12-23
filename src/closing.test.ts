import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerOf } from './program.ts';
import type { Came } from './program.ts';
import { partsIn } from '../scripts/courses.mjs';

// A closing sentence is drawn by moonglass's Prose, which reads it with the kit's own Markdown reader. Where the kit stands beside
// this folder, these read each sentence as the page does; without it they say they were skipped.
type Inline = { kind: string; text?: string; href?: string; children?: Inline[] };
type Kit = { parseMarkdown: (source: string) => { blocks: { kind: string; children?: Inline[] }[] }; plainOf: (nodes: readonly Inline[]) => string };
const kit = (await import(new URL('../../moonglass/src/core/markdown.ts', import.meta.url).href).catch(() => null)) as Kit | null;
const withKit = { skip: !kit && 'moonglass is not beside this folder, so its Markdown cannot be read here' };

/** The one paragraph a sentence is drawn as. */
const drawn = (source: string): Inline[] => {
  const { blocks } = kit!.parseMarkdown(source);
  assert.deepEqual(blocks.map((one) => one.kind), ['paragraph'], `it is drawn as one paragraph: ${source}`);
  return blocks[0]!.children!;
};
const pieces = (nodes: readonly Inline[]): Inline[] => nodes.flatMap((one) => [one, ...pieces(one.children ?? [])]);
/** The words a reader should see: the sentence with its code marks, strong marks, links' addresses and escapes taken off. */
const meant = (said: string): string =>
  said
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/\\(.)/g, '$1');

const came = (more: Partial<Came> = {}): Came => ({ stage: 'run', output: '', errors: '', exit: 0, ms: 1, stopped: null, ...more });
type Lesson = { id: string; done?: string };
const lessons = (partsIn([new URL('../courses', import.meta.url).pathname]) as { part: { lessons: Lesson[] } }[]).flatMap(({ part }) => part.lessons);
const closing = lessons.filter((one): one is Lesson & { done: string } => one.done !== undefined);

test('in the page, the Tokenizers closing sentence shows at and th in code style, with no backquote left', withKit, () => {
  const pairs = closing.find((one) => one.done.startsWith('`at` comes 9 times'));
  assert.ok(pairs, 'the Tokenizers lesson that counts pairs closes with its sentence');
  const answer = answerOf({ tests: 'check()', done: pairs.done }, came({ output: '@ok at comes 9 times' }));
  assert.equal(answer.markdown, true);
  const all = pieces(drawn(answer.says));
  assert.deepEqual(all.filter((one) => one.kind === 'code').map((one) => one.text), ['at', 'th']);
  assert.ok(all.every((one) => !one.text?.includes('`')), 'no backquote is left in its words');
});

test('in the page, every closing sentence of every course is one paragraph whose words come out as written, with none swallowed as emphasis', withKit, () => {
  assert.ok(closing.length > 300, `the courses have their closing sentences: ${closing.length} were found`);
  for (const { id, done } of closing) assert.equal(kit!.plainOf(drawn(done)), meant(done), `${id}: "${done}" is not drawn as written`);
  // What the check above is there for: a sum written with stars would lose them, and is caught.
  assert.notEqual(kit!.plainOf(drawn('The area is x*x and the other is y*y.')), meant('The area is x*x and the other is y*y.'));
});

test('in the page, a tag or an address that would run in a closing sentence stays inert', withKit, () => {
  const all = pieces(drawn('Now <script>alert(1)</script> and <b>this</b>, [here](javascript:alert(1)) and [there](https://example.org).'));
  assert.deepEqual([...new Set(all.map((one) => one.kind))].sort(), ['link', 'text']);
  assert.ok(all.some((one) => one.kind === 'text' && one.text?.includes('<script>')), 'the tag is kept as text');
  assert.deepEqual(all.filter((one) => one.kind === 'link').map((one) => one.href), ['https://example.org'], 'only an address a page may follow is linked');
});
