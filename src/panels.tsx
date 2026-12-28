// The panels: each reads the bench, is drawn again as it changes (`useHeard`), and asks for every change through it.

import { useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { CodeView, Dialog, DiffView, FigureTable, MarkdownEditor, Plot, Prose, tooltip, TransportBar, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import { verdictOf } from './bench.ts';
import { DraftLine } from './draftview.tsx';
import { Again, Hints } from './pageview.tsx';
import type { Code, Component } from './tree.ts';
import { KEPT_BEFORE, wordsIn } from './before.ts';
import { unmarked } from './notebook.ts';
import { goneSaid, settledNotice } from './notices.ts';
import type { Differs } from './updates.ts';
import { fieldName } from './updates.ts';
import { isCode } from './tree.ts';
import { explained, MEMORY_FROM, MEMORY_SIZE, REGISTERS, wordAt } from './riscv.ts';
import { checkable } from './steps.ts';
import type { Leans } from './visualsview.tsx';
import { LeansOn } from './visualsview.tsx';

/** A file named in a lesson, where a notebook has it whole: its name, which opens it. */
function FileName({ bench, lesson, name, onOpen }: { bench: Bench; lesson: Component; name: string; onOpen: (id: string) => void }) {
  const file = bench.tree.children(lesson.in).find((one) => isCode(one) && one.name.toLowerCase() === name.toLowerCase());
  return file ? (
    <p>
      <button type="button" class="mf-step mf-file" onClick={() => onOpen(file.id)}>
        {file.name}
      </button>
    </p>
  ) : null;
}

const listed = (all: readonly string[]) => (all.length < 2 ? (all[0] ?? '') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`);

/** A lesson both the person and a newer version changed: theirs is what is seen, and they choose. Compare shows the two side by side, in a
 *  dialog wide enough for both. Drawn at the head of the lesson, in the Lesson panel and on the page alike; after a press, Undo puts
 *  back what they had. One no longer shipped says so there, and the title of the lesson that took its place opens that (`onLesson`). */
export function Update({ app, bench, title, onLesson }: { app: MoonGlass; bench: Bench; title: string; onLesson: (id: string) => void }) {
  const [layout, setLayout] = useState<Parameters<typeof DiffView>[0]['layout']>('side');
  const [comparing, setComparing] = useState(false);
  const { update, gone, tookPlace } = bench;
  if (gone) {
    const { first, took, last } = goneSaid(tookPlace && { title: tookPlace.lesson.name, language: tookPlace.language ?? 'newer' });
    const words = tookPlace && wordsIn(tookPlace.tree, tookPlace.lesson);
    return (
      <p class="mf-update" role="status">
        <strong>{first}</strong>{' '}
        {took && (
          <>
            {took.before}
            <button type="button" class="mf-step mf-took" onClick={() => words && onLesson(words.id)}>
              {took.title}
            </button>
            {took.after}{' '}
          </>
        )}
        {last}
      </p>
    );
  }
  if (!update.length) return null;
  const settle = (take: boolean) => {
    setComparing(false);
    const back = bench.settleUpdate(take);
    if (back) settledNotice(app.toasts, take ? `The newer version of ${title} is taken` : `${title} is kept as you had it`, back);
  };
  const choices = (
    <>
      <button type="button" class="mg-control mg-button ghost" onClick={() => settle(false)}>
        Keep mine
      </button>
      <button type="button" class={comparing ? 'mg-control mg-button' : 'mg-control mg-button ghost'} onClick={() => settle(true)}>
        Take theirs
      </button>
    </>
  );
  const named = (one: Differs) => fieldName(one).replace(/^./, (first) => first.toUpperCase());
  return (
    <div class="mf-update" role="status">
      <p>
        <strong>An update to this lesson is available.</strong> You changed {listed(update.map(fieldName))}, and so did the newer version. What you see is yours.
      </p>
      <div class="ask-row">
        <button type="button" class="mg-control mg-button ghost" onClick={() => setComparing(true)}>
          Compare
        </button>
        {choices}
      </div>
      <Dialog open={comparing} onClose={() => setComparing(false)} label={`Compare: ${title}`} size="large" footer={choices}>
        <div class="mf-compare">
          {update.map((one) =>
            one.field === 'words' || one.field === 'code' ? (
              <DiffView key={one.step ?? one.field} older={one.mine} newer={one.theirs} label={`The two versions of ${fieldName(one)}`} layout={layout} onLayout={setLayout} names={['Mine', 'Theirs']} head={<strong>{named(one)}</strong>} />
            ) : (
              <dl key={one.field} class="mf-sides">
                <dt>{named(one)}</dt>
                <dd>
                  Mine: <strong>{one.mine}</strong>
                </dd>
                <dd>
                  Theirs: <strong>{one.theirs}</strong>
                </dd>
              </dl>
            ),
          )}
        </div>
      </Dialog>
    </div>
  );
}

export function Lesson({ app, bench, leans, onOpen, onLesson }: { app: MoonGlass; bench: Bench; leans: Leans; onOpen: (id: string) => void; onLesson: (id: string) => void }) {
  useHeard(bench.listen);
  const { answer, series, lesson, refusal } = bench;
  const lab = bench.tree.labOf(lesson);
  const [writing, setWriting] = useState<string | null>(null);
  if (!lesson && !bench.code)
    return (
      <div class="mf-empty">
        <h2>Nothing here yet</h2>
        <p>Begin with one of these, or ask for a lesson: “Teach me how a loop works”.</p>
        <div class="ask-row">
          {([['new.lesson', 'A lesson'], ['new.notebook', 'A notebook'], ['new.assembly', 'Assembly'], ['new.shader', 'A shader'], ['new.recipe', 'A recipe']] as const).map(([id, label]) => (
            <button key={id} type="button" class="mg-control mg-button" onClick={() => app.run(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>
    );
  if (!lesson) return <p class="mf-none">No lesson goes with this file. Add one under Projects, from ⋯, or ask for one: “Teach me how a loop works”.</p>;
  const text = bench.codeOf(lesson.id);
  const edits = writing === lesson.id || !text;
  const at = series.findIndex((one) => one.id === lesson.id);
  return (
    <div class="mf-lesson" key={lesson.id} data-writes={lesson.id}>
      <div class="mf-which">
        <span>{at < 0 ? KEPT_BEFORE : `${at + 1} of ${series.length}`}</span>
        <button type="button" class="mg-control mg-button ghost" disabled={!bench.onTo(-1)} onClick={() => app.run('lab.back')}>
          Back
        </button>
        <button type="button" class="mg-control mg-button ghost" disabled={!bench.onTo(1)} onClick={() => app.run('lab.next')}>
          Next
        </button>
        <button type="button" class="mg-control mg-button ghost" {...tooltip('Opens this lesson as one page, its words and its code together, each piece run where it stands')} onClick={() => app.run('notebook.open')}>
          Notebook
        </button>
      </div>
      <Update key={lesson.id} app={app} bench={bench} title={bench.tree.titleOf(lesson)} onLesson={onLesson} />
      <DraftLine bench={bench} id={lesson.id} />
      {bench.code && <DraftLine bench={bench} id={bench.code.id} />}
      <h2>{bench.tree.titleOf(lesson)}</h2>
      {edits ? <MarkdownEditor label="The lesson" value={text} onChange={(said) => (setWriting(lesson.id), bench.write(lesson.id, said))} groups={[]} kinds={[]} prose={{ hideComments: true }} placeholder="What is it, why is it so, and what is there to try?" /> : <Prose source={unmarked(bench.inWords(text, lesson))} look="article" fences={{ file: ({ text: name }) => <FileName bench={bench} lesson={lesson} name={name.trim()} onOpen={onOpen} />, learn: ({ text: ids }) => <LeansOn text={ids} leans={leans} /> }} />}
      {bench.code && <Again bench={bench} file={bench.code.id} />}
      {!edits && checkable(lab) && (
        <button type="button" class="mg-control mg-button mf-check" onClick={() => app.run('lab.check')}>
          Check my answer
        </button>
      )}
      {/* No paragraph of its own: what the kit draws from Markdown brings one. */}
      <div class="mf-answer" role="status" data-right={answer && !refusal ? String(answer.right) : undefined}>
        {refusal}
        {answer && !refusal && (
          <>
            {verdictOf(answer) && <strong>{verdictOf(answer)}</strong>} {answer.markdown ? <Prose source={answer.says} look="article" /> : answer.says}{answer.besides && <p class="mf-besides"> {answer.besides}</p>}
          </>
        )}
      </div>
      {!edits && bench.code && bench.folder.files.some((one) => one.id === bench.code!.id) && <Hints key={bench.code.id} app={app} bench={bench} file={bench.code.id} />}
    </div>
  );
}

/** A lesson's own text as a file, its Markdown whole: the one text its page is drawn from, so that what is written in either is in the
 *  other at once. */
export function LessonFile({ bench }: { bench: Bench }) {
  useHeard(bench.listen);
  const { lesson } = bench.folder;
  if (!lesson) return <p class="mf-none">No lesson is open.</p>;
  return (
    <div class="mf-lesson" key={lesson.id} data-writes={lesson.id}>
      <DraftLine bench={bench} id={lesson.id} />
      {bench.writingsOf(lesson.id).length > 0 && (
        <p class="mf-says" role="status">
          Words are being written on the lesson’s page. They are not in this text until Done is pressed there.
        </p>
      )}
      <MarkdownEditor label={`${bench.tree.titleOf(lesson)}, its Markdown`} value={bench.codeOf(lesson.id)} height={Math.max(360, innerHeight - 200)} onChange={(said) => bench.write(lesson.id, said)} groups={[]} kinds={[]} prose={{ hideComments: true }} />
    </div>
  );
}

/** The words of whoever points at a line, over the code and in the colour of its mark. */
export function Pointed({ bench, in: kind }: { bench: Bench; in: Code }) {
  const { pointed, code } = bench;
  return pointed && code?.kind === kind && pointed.says ? (
    <p class="mf-pointed" role="status">
      Line {pointed.line}: {pointed.says}
    </p>
  ) : null;
}

export function AssemblyCode({ app, bench }: { app: MoonGlass; bench: Bench }) {
  useHeard(bench.listen);
  const { assembly, program, now, problems, pointed } = bench;
  if (!assembly) return <p class="mf-none">This part has no assembly. Add a file under Projects, from ⋯.</p>;
  const line = program && now && now.stopped === null ? program.instructions[now.pc / 4]!.line : null;
  return (
    <div class="mf-code" data-mf-lang="assembly" data-writes={assembly.id}>
      <div class="mf-run">
        <TransportBar model={bench.transport} app={app} label="The run" />
        <p class="mf-says" role="status" data-failed={now?.failed ? '' : undefined}>
          {program && now ? explained(program, now) : 'Mend the marked line, and it can be run.'}
        </p>
        <Pointed bench={bench} in="assembly" />
      </div>
      {/* The kit's colours know no assembly yet: the shell's are borrowed, for its comments and numbers. */}
      <CodeView key={assembly.id} look="page" lang="shell" label={assembly.name} editable text={bench.codeOf(assembly.id)} onChange={(code) => bench.write(assembly.id, code)} problems={problems} marks={[...(pointed && bench.code?.id === assembly.id ? [{ line: pointed.line, says: pointed.says, tone: 2 }] : []), ...(line === null ? [] : [{ line, says: 'Runs next' }])]} />
    </div>
  );
}

export function ShaderCode({ bench, onCode }: { bench: Bench; onCode: (code: string) => void }) {
  useHeard(bench.listen);
  const { shader, shaderProblems, pointed, code } = bench;
  if (!shader) return <p class="mf-none">This part has no shader. Add a file under Projects, from ⋯.</p>;
  return (
    <div class="mf-code" data-mf-lang="shader" data-writes={shader.id}>
      <div class="mf-run">
        <p class="mf-says" role="status">
          {shaderProblems.length ? 'The picture is the last one that worked.' : 'The picture follows as you type.'}
        </p>
        <Pointed bench={bench} in="shader" />
      </div>
      <CodeView key={shader.id} look="page" lang="glsl" label={shader.name} editable text={bench.codeOf(shader.id)} onChange={onCode} problems={shaderProblems} marks={pointed && code?.id === shader.id ? [{ ...pointed, tone: 2 }] : []} />
    </div>
  );
}

// No commas below ten thousand: an address reads the same in the code, the lesson and here.
const said = (n: number) => (Math.abs(n) < 10_000 ? String(n) : n.toLocaleString('en')).replace('-', '−');

export function Registers({ bench }: { bench: Bench }) {
  useHeard(bench.listen);
  const { now, before, uses, assembly, program } = bench;
  if (!assembly) return <p class="mf-none">This part has no assembly to run.</p>;
  if (!now || !program) return <p class="mf-none">There is nothing to show until the code can be read.</p>;
  const touched = new Set(program.instructions.flatMap((one) => [one.rd, one.rs1, one.rs2]));
  const rows = REGISTERS.map((name, at) => ({ name, at, value: now.registers[at]!, was: before?.registers[at] ?? null }))
    .filter(({ at }) => at !== 0 && touched.has(at))
    .map(({ name, value, was }) => ({ name, value, for: uses[name] ?? '', was: was !== null && was !== value ? was : null }));
  // Where the program keeps things: its data, and whatever it has written since.
  const first = program.data;
  let end = program.named.size ? Math.max(...program.named.values()) - MEMORY_FROM + 4 : 0;
  for (let at = 0; at < MEMORY_SIZE; at += 1) if (now.memory[at] !== first[at] || first[at]) end = Math.max(end, at + 1);
  const pointed = new Map(rows.filter(({ value }) => value >= MEMORY_FROM && value < MEMORY_FROM + MEMORY_SIZE).map(({ name, value }) => [value & ~3, name]));
  const words = Array.from({ length: Math.min(24, Math.ceil(end / 4)) }, (_, k) => MEMORY_FROM + k * 4).map((address) => ({ address, value: wordAt(now.memory, address), at: pointed.get(address) ?? '', was: before && wordAt(before.memory, address) !== wordAt(now.memory, address) }));
  return (
    <div class="mf-see">
      <FigureTable
        label="Registers"
        rowsAs="middle"
        keyOf={(row) => String(row.name)}
        columns={[
          { key: 'name', name: 'Register', said: (value) => <code>{String(value)}</code> },
          { key: 'for', name: 'What it is for' },
          { key: 'was', name: 'Before', numeric: true, said: (value) => (value === null ? '' : said(value as number)), quiet: () => true },
          { key: 'value', name: 'Now', numeric: true, said: (value, row) => <span class={row.was === null ? 'mf-value' : 'mf-value is-new'}>{said(value as number)}</span> },
        ]}
        rows={rows}
      />
      {words.length > 0 && (
        <FigureTable
          label="Memory"
          rowsAs="middle"
          keyOf={(row) => String(row.address)}
          columns={[
            { key: 'address', name: 'Address', said: (value) => <code>{String(value)}</code> },
            { key: 'at', name: 'Pointed to by', said: (value) => (value ? <code>{String(value)}</code> : '') },
            { key: 'value', name: 'Holds', numeric: true, said: (value, row) => <span class={row.was ? 'mf-value is-new' : 'mf-value'}>{said(value as number)}</span> },
          ]}
          rows={words}
        />
      )}
    </div>
  );
}

const MOST_SHOWN = 400;
export function OverTime({ bench }: { bench: Bench }) {
  useHeard(bench.listen);
  const { uses, watch, states, at } = bench;
  const index = (REGISTERS as readonly string[]).indexOf(watch);
  if (!states.length) return <p class="mf-none">There is nothing to show until the code can be read.</p>;
  const from = Math.max(0, at - MOST_SHOWN);
  const shown = states.slice(from, at + 1);
  return (
    <div class="mf-time">
      <Plot title={`${watch}${uses[watch] ? `: ${uses[watch]}` : ''}, after each step`} width="fill" height="fill" labels={shown.map((one) => String(one.steps))} series={[{ name: watch, values: shown.map((one) => one.registers[index]!) }]} legend="words" labelsAt="ends" />
    </div>
  );
}
