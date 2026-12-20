// An earlier run beside what the same file comes to now. The earlier one is made again from its code, so that two pictures can be set
// against each other dot by dot; the times it took are those it took then.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { FigureTable, Plot, Segmented, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Artifact } from './artifacts.ts';
import type { Bench } from './bench.ts';
import { Kitchen } from './engine/kitchen.ts';
import { Prints, TALL, WIDE } from './prints.ts';
import { assemble, REGISTERS, runOf } from './riscv.ts';
import type { Run } from './runs.ts';
import { differ } from './runs.ts';
import type { Light } from './shader.ts';

export interface CompareProps {
  app: MoonGlass;
  bench: Bench;
  light: () => Light;
  one: Artifact;
  run: Run;
}

const WAYS = ['beside', 'apart'] as const;
const WAY_NAMES = { beside: 'Side by side', apart: 'Difference' } as const;
interface Dots {
  width: number;
  height: number;
  data: Uint8ClampedArray<ArrayBuffer>;
}

/** Two pictures, side by side or as the one thing that is other in them. */
function Pictures({ was, now, wait }: { was: Dots | null; now: Dots | null; wait: string }) {
  const [way, setWay] = useState<(typeof WAYS)[number]>('beside');
  const [first, second, third] = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)];
  const same = was && now && was.width === now.width && was.height === now.height;
  const apart = useMemo(() => (same ? differ(was.data, now.data) : null), [was, now]);
  const draw = (canvas: HTMLCanvasElement | null, dots: Dots | null) => {
    if (!canvas || !dots) return;
    [canvas.width, canvas.height] = [dots.width, dots.height];
    canvas.getContext('2d')!.putImageData(new ImageData(dots.data, dots.width, dots.height), 0, 0);
  };
  useEffect(() => {
    draw(first.current, was);
    draw(second.current, now);
    if (apart && was) draw(third.current, { ...was, data: apart.picture });
  }, [was, now, apart, way]);
  if (!was || !now) return <p class="mf-none">{wait}</p>;
  return (
    <div class="cp">
      <div class="cp-head">
        <Segmented label="How they are compared" options={WAYS} names={WAY_NAMES} value={way} onChange={setWay} />
        <span role="status">{!apart ? `They are of two sizes: ${was.width} × ${was.height} and ${now.width} × ${now.height}.` : apart.share ? `${(apart.share * 100).toFixed(apart.share < 0.01 ? 2 : 0)} % of it is another colour, by ${apart.most} of 255 at most.` : 'Every dot is the same.'}</span>
      </div>
      <div class="af-stage">
        {way === 'beside' || !apart ? (
          <>
            <div class="af-one">
              <canvas class="af-picture" ref={first} role="img" aria-label="Before" />
              <p class="mf-hint">Before</p>
            </div>
            <div class="af-one">
              <canvas class="af-picture" ref={second} role="img" aria-label="Now" />
              <p class="mf-hint">Now</p>
            </div>
          </>
        ) : (
          <div class="af-one">
            <canvas class="af-picture" ref={third} role="img" aria-label="Where they differ" />
            <p class="mf-hint">Black where they are the same; four times as bright as the difference is</p>
          </div>
        )}
      </div>
    </div>
  );
}

/** The recipe as it was, done again by an engine of this view's own, at the step that is looked at. */
function Recipes({ bench, one, run }: CompareProps) {
  const [, again] = useState(0);
  const kitchen = useMemo(() => new Kitchen(() => again((n) => n + 1), () => () => {}), []);
  useEffect(() => () => kitchen.close(), []);
  useEffect(() => kitchen.cook(run.code, true), [run]);
  const { kitchen: here } = bench;
  const ready = kitchen.doneWith(run.code);
  const step = here.play.at;
  // At its end they are both seen at their end, however many steps each has.
  const was = ready ? (step >= here.done.length ? kitchen.done.at(-1) : kitchen.done[Math.max(0, step - 1)]) : undefined;
  const dots = (picture: NonNullable<typeof was>['picture'] | undefined): Dots | null => (picture ? { width: picture.width, height: picture.height, data: new Uint8ClampedArray(picture.data) } : null);
  const [a, b] = [was?.picture, here.now?.picture];
  const pictures = useMemo(() => [dots(a), dots(b)] as const, [a, b]);
  if (one.type === 'picture') return <Pictures was={pictures[0]} now={pictures[1]} wait={kitchen.none ? `rocketfactory’s engine is not here. ${kitchen.none}` : ready ? 'One of them has no picture at this step.' : 'Making the earlier one again…'} />;
  const took = run.took ?? (ready ? kitchen.done.map((each) => each.took) : []);
  const rows = Array.from({ length: Math.max(took.length, here.done.length) }, (_, at) => ({
    at: at + 1,
    was: kitchen.command(kitchen.steps[at]?.id)?.title ?? kitchen.steps[at]?.id ?? '',
    what: here.command(here.steps[at]?.id)?.title ?? here.steps[at]?.id ?? '',
    before: took[at] ?? null,
    now: here.done[at]?.took ?? null,
  }));
  const sum = (all: readonly (number | null)[]) => all.reduce<number>((total, each) => total + (each ?? 0), 0);
  const ms = (value: unknown) => (value === null ? '' : (value as number) < 10 ? (value as number).toFixed(1) : String(Math.round(value as number)));
  return (
    <div class="mf-see">
      <FigureTable
        label="What every step took, before and now"
        rowsAs="middle"
        columns={[
          { key: 'at', name: 'Step', numeric: true },
          { key: 'what', name: 'What it does', said: (value, row) => (row.was && value && row.was !== value ? `${String(row.was)} → ${String(value)}` : String(value || row.was)) },
          { key: 'before', name: 'Before, ms', numeric: true, said: ms },
          { key: 'now', name: 'Now, ms', numeric: true, said: ms },
        ]}
        rows={[...rows, { at: '', was: '', what: 'All of it', before: sum(took), now: sum(here.done.map((each) => each.took)) }]}
      />
      <p class="cp-note">
        {run.took ? 'The earlier times are from then.' : 'It was made again just now for its times.'} One run is one try: a few milliseconds either way say nothing.
        {run.engine && here.engine && run.engine !== here.engine && ` It was done by another build of rocketfactory, ${run.engine}; now it is ${here.engine}.`}
      </p>
    </div>
  );
}

/** The shader as it was and as it is, drawn by one device in the same moment. */
function Shaders({ app, bench, light, run }: CompareProps) {
  useHeard(bench.listen);
  const [seen, setSeen] = useState<readonly [Dots | null, Dots | null]>([null, null]);
  const prints = useMemo(() => new Prints(app.frames, light, () => {}), []);
  const [a, b] = [useMemo(() => Object.assign(document.createElement('canvas'), { width: WIDE, height: TALL }), []), useMemo(() => Object.assign(document.createElement('canvas'), { width: WIDE, height: TALL }), [])];
  const code = bench.shader ? bench.codeOf(bench.shader.id) : '';
  const reads = bench.kitchen.now?.picture ?? null;
  useEffect(() => {
    prints.place(0)(a);
    prints.place(1)(b);
    const dots = (canvas: HTMLCanvasElement): Dots => ({ width: WIDE, height: TALL, data: canvas.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, WIDE, TALL).data as Dots['data'] });
    // Read back a few times a second and no more: each is half a million dots set against as many.
    let last = 0;
    prints.onDrawn = () => {
      const now = performance.now();
      if (now - last < 200) return void (prints.owes = true);
      last = now;
      setSeen([dots(a), dots(b)]);
    };
    return () => prints.dispose();
  }, []);
  useEffect(() => prints.set([{ at: 0, code: run.code, reads }, { at: 1, code, reads }]), [run, code, reads]);
  useEffect(() => prints.again(), [JSON.stringify(light())]);
  return <Pictures was={seen[0]} now={seen[1]} wait={prints.none ?? 'Drawing the earlier one again…'} />;
}

function Programs({ bench, one, run }: CompareProps) {
  const ends = useMemo(() => {
    const ranOf = (code: string) => {
      const { program } = assemble(code);
      return program ? { program, states: runOf(program) } : null;
    };
    return [ranOf(run.code), bench.assembly ? ranOf(bench.codeOf(bench.assembly.id)) : null] as const;
  }, [run, bench.program]);
  const [was, now] = ends;
  if (!was || !now) return <p class="mf-none">Mend the marked line first: there is nothing to compare with until it runs.</p>;
  const { watch } = bench;
  const index = (REGISTERS as readonly string[]).indexOf(watch);
  if (one.type === 'chart') {
    const [a, b] = [was, now].map((each) => each.states.slice(0, 400).map((state) => state.registers[index]!)) as [number[], number[]];
    const labels = Array.from({ length: Math.max(a.length, b.length) }, (_, at) => String(at));
    const whole = (all: number[]) => labels.map((_, at) => all[at] ?? null) as number[];
    return <Plot title={`${watch}, after each step`} width="fill" height="fill" labels={labels} series={[{ name: 'Before', values: whole(a) }, { name: 'Now', values: whole(b) }]} legend="words" labelsAt="ends" />;
  }
  const touched = new Set([was, now].flatMap((each) => each.program.instructions.flatMap((one) => [one.rd, one.rs1, one.rs2])));
  const [x, y] = [was.states.at(-1)!, now.states.at(-1)!];
  return (
    <div class="mf-see">
      <FigureTable
        label="Where each ends, before and now"
        rowsAs="middle"
        columns={[
          { key: 'name', name: 'At the end', said: (value) => <code>{String(value)}</code> },
          { key: 'before', name: 'Before', numeric: true },
          { key: 'now', name: 'Now', numeric: true, said: (value, row) => <span class={value === row.before ? 'mf-value' : 'mf-value is-new'}>{String(value)}</span> },
        ]}
        rows={[...REGISTERS.flatMap((name, at) => (at && touched.has(at) ? [{ name, before: x.registers[at]!, now: y.registers[at]! }] : [])), { name: 'steps', before: x.steps, now: y.steps }]}
      />
    </div>
  );
}

export function Compared(props: CompareProps) {
  const kind = props.one.of?.kind;
  return kind === 'recipe' ? <Recipes {...props} /> : kind === 'shader' ? <Shaders {...props} /> : kind === 'program' ? null : <Programs {...props} />;
}
