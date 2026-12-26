// The artifacts of a project: what its files come to, by type, the one that is chosen drawn as it is now. One can be kept as it is, be
// looked at beside what its file comes to later, and be saved as a file.

import type { ComponentChildren } from 'preact';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import { localFiles } from '../../moonglass/src/core/localfiles.ts';
import { FigureTable, Plot, Segmented, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Artifact, Content, Type } from './artifacts.ts';
import { artifactsOf, contentOf, csvOf, keptName, outputsOf, taken, TYPE_NAMES, TYPES } from './artifacts.ts';
import type { Bench, Wrote } from './bench.ts';
import { EnginePicture, Steps } from './engine/panels.tsx';
import { Compared } from './compareview.tsx';
import { whatChanged } from './runs.ts';
import { UNDO_MS } from './notices.ts';
import { OverTime, Registers } from './panels.tsx';
import { Prints, TALL, WIDE } from './prints.ts';
import type { Light } from './shader.ts';

export interface ArtifactsProps {
  app: MoonGlass;
  bench: Bench;
  light: () => Light;
  /** Draws the simulation that is open. */
  page: () => ComponentChildren;
}

/** The picture of the shader that is open, drawn by a device of this widget's own. */
function ShaderPicture({ app, bench, light }: Omit<ArtifactsProps, 'page'>) {
  useHeard(bench.listen);
  const [, again] = useState(0);
  const prints = useMemo(() => new Prints(app.frames, light, () => again((n) => n + 1)), []);
  const place = useMemo(() => prints.place(0), []);
  useEffect(() => () => prints.dispose(), []);
  const code = bench.shader ? bench.codeOf(bench.shader.id) : '';
  const reads = bench.kitchen.now?.picture ?? null;
  useEffect(() => prints.set([{ at: 0, code, reads }]), [code, reads]);
  useEffect(() => prints.again(), [JSON.stringify(light())]);
  return prints.none ? <p class="mf-none">{prints.none}</p> : <canvas class="af-picture" ref={place} width={WIDE} height={TALL} role="img" aria-label={`The picture of ${bench.shader?.name ?? ''}`} />;
}

/** An output of the file that is open, as it is now. */
function Output({ what, kind, ...with_ }: ArtifactsProps & { what: string | null; kind: string | undefined }) {
  const { bench } = with_;
  if (kind === 'simulation') return <>{with_.page()}</>;
  if (what === 'steps') return <Steps bench={bench} />;
  if (what === 'registers') return <Registers bench={bench} />;
  if (what === 'time') return <OverTime bench={bench} />;
  return kind === 'shader' ? <ShaderPicture {...with_} /> : <EnginePicture {...with_} />;
}

/** One that is kept, as it was. */
function Kept({ text, label }: { text: string; label: string }) {
  const content = useMemo(() => contentOf(text), [text]);
  if (!content) return <p class="mf-none">What is in this one cannot be read any more.</p>;
  if (content.type === 'picture') return <img class="af-picture" src={content.image} alt={label} />;
  if (content.type === 'chart') return <Plot title={content.title} width="fill" height="fill" labels={content.labels} series={[{ name: content.name, values: content.values }]} legend="words" labelsAt="ends" />;
  return (
    <div class="mf-see">
      <FigureTable label={label} rowsAs="middle" columns={content.columns} rows={content.rows} />
    </div>
  );
}

const imageOf = (canvas: HTMLCanvasElement): Content => ({ type: 'picture', image: canvas.toDataURL('image/webp', 0.95), width: canvas.width, height: canvas.height });
async function pngOf(image: string): Promise<Blob> {
  const drawn = new Image();
  drawn.src = image;
  await drawn.decode();
  const canvas = new OffscreenCanvas(drawn.naturalWidth, drawn.naturalHeight);
  canvas.getContext('2d')!.drawImage(drawn, 0, 0);
  return canvas.convertToBlob({ type: 'image/png' });
}

const clock = (at: number) => new Date(at).toLocaleString([], Date.now() - at > 20 * 3_600_000 ? { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' } : { hour: '2-digit', minute: '2-digit' });

/** The runs there have been of the file, each by when it was and what is other in the code since: pressed, it is compared with now. */
function Earlier({ app, bench, file }: { app: MoonGlass; bench: Bench; file: string }) {
  const code = bench.codeOf(file);
  const { earlier } = bench;
  const runs = bench.runs.of(file).filter((one) => one.code !== code || (one.engine && bench.kitchen.engine && one.engine !== bench.kitchen.engine));
  if (!runs.length) return null;
  const back = () => {
    if (!earlier) return;
    const put = ({ written, text }: Wrote) => void (written && bench.onWritten(file, text));
    const back = earlier.code;
    put(bench.write(file, back));
    bench.compare(null);
    app.toasts.add('That code is back', { ms: UNDO_MS, action: { label: 'Undo', run: () => put(bench.takeBack(file, code, back)) } });
  };
  return (
    <div class="af-runs">
      <div class="af-runs-head">
        <span>Compare with</span>
        {earlier && (
          <button type="button" class="mg-control mg-button quiet" onClick={back}>
            Put that code back
          </button>
        )}
      </div>
      <div class="af-list" role="listbox" aria-label="Earlier runs">
        <button type="button" role="option" aria-selected={!earlier} onClick={() => bench.compare(null)}>
          Nothing
        </button>
        {runs.map((one) => (
          <button key={one.at} type="button" role="option" aria-selected={earlier?.at === one.at} onClick={() => bench.compare(one.at)}>
            <span class="af-when">{clock(one.at)}</span> {whatChanged(one.code, code)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Artifacts(props: ArtifactsProps) {
  const { app, bench } = props;
  useHeard(bench.listen);
  const stage = useRef<HTMLDivElement>(null);
  const [both, setBoth] = useState(false);
  const all = artifactsOf(bench);
  const one = bench.artifact;
  if (!one) return <p class="mf-none">Nothing is made here yet. What a file comes to, a picture, a table or a chart, is seen here as it runs.</p>;
  const types = TYPES.filter((type) => all.some((each) => each.type === type));
  const ofType = all.filter((each) => each.type === one.type);
  const kept = one.what === null && one.of?.id !== one.id;
  const first = (type: Type) => all.find((each) => each.type === type && each.of?.id === bench.code?.id) ?? all.find((each) => each.type === type)!;
  const nameOf = (each: Artifact) => (each.what && ofType.filter((other) => other.what).length > 1 ? each.of!.name : each.what ? `${each.of!.name}: ${each.name.toLowerCase()}` : each.name);
  const now = kept && one.of ? outputsOf(one.of).find((each) => each.type === one.type) : null;
  const run = kept ? null : bench.earlier;
  const isOpen = now && one.of?.kind !== 'simulation' && bench.shown[one.of!.kind as 'recipe']?.id === one.of!.id;

  /** What is seen, as it would be kept. */
  const content = (): Content | null => {
    if (kept) return contentOf(bench.codeOf(one.id));
    if (one.type !== 'picture') return taken(bench, one.what!);
    const canvas = stage.current?.querySelector('canvas');
    return canvas ? imageOf(canvas) : null;
  };
  const keep = () => {
    const what = content();
    if (!what || !one.of) return void app.toasts.add('There is nothing to keep yet.', { kind: 'error' });
    const text = JSON.stringify(what);
    const made = bench.tree.keep(one.of, one.type, keptName(bench, one), text);
    if (bench.codeOf(made.id) !== text) {
      bench.tree.remove(made.id);
      return void app.toasts.add('This browser has no room left to keep it. The desktop app has.', { kind: 'error' });
    }
    app.toasts.add(`Kept as “${made.name}”`, { action: { label: 'See it', run: () => bench.see(made.id) } });
  };
  const save = async () => {
    const what = kept || one.type !== 'page' ? content() : null;
    const name = (kept ? one.name : keptName(bench, one)).replace(/[\\/:*?"<>|]+/g, ' ');
    if (one.type === 'page') await localFiles().save!({ name: `${one.name}.html`, type: 'text/html', content: new Blob([bench.codeOf(one.id)], { type: 'text/html' }) });
    else if (!what) app.toasts.add('There is nothing to save yet.', { kind: 'error' });
    else if (what.type === 'picture') await localFiles().save!({ name: `${name}.png`, type: 'image/png', content: await pngOf(what.image) });
    else await localFiles().save!({ name: `${name}.csv`, type: 'text/csv', content: new Blob([csvOf(what)!], { type: 'text/csv' }) });
  };

  return (
    <div class="af">
      <div class="af-head">
        <Segmented label="Type" options={types} names={TYPE_NAMES} value={one.type} onChange={(type) => bench.see(first(type).id)} />
      </div>
      <div class="af-list" role="listbox" aria-label={TYPE_NAMES[one.type]}>
        {ofType.map((each) => (
          <button key={each.id} type="button" role="option" aria-selected={each.id === one.id} onClick={() => bench.see(each.id)}>
            {nameOf(each)}
          </button>
        ))}
      </div>
      <div class="af-stage" ref={stage} data-type={one.type} data-both={(both && kept && now) || undefined}>
        <div class="af-one">
          {run ? <Compared key={`${one.id}:${run.at}`} app={app} bench={bench} light={props.light} one={one} run={run} /> : kept ? <Kept key={one.id} text={bench.codeOf(one.id)} label={one.name} /> : <Output key={one.id} {...props} what={one.what} kind={one.of?.kind} />}
          {both && kept && now && <p class="mf-hint">As it was kept</p>}
        </div>
        {both && kept && now && (
          <div class="af-one">
            {isOpen ? <Output key={now.id} {...props} what={now.what} kind={one.of?.kind} /> : <p class="mf-none">{one.of!.name} is not open now.</p>}
            <p class="mf-hint">{one.of!.name}, as it is now</p>
          </div>
        )}
      </div>
      {!kept && one.what && <Earlier app={app} bench={bench} file={one.of!.id} />}
      <div class="af-foot">
        {kept && now && (
          <button type="button" class="mg-control mg-button quiet" aria-pressed={both} onClick={() => (both ? setBoth(false) : (bench.beside(one.id), setBoth(true)))}>
            Beside what it is now
          </button>
        )}
        {!kept && one.type !== 'page' && (
          <button type="button" class="mg-control mg-button quiet" onClick={keep}>
            Keep as it is now
          </button>
        )}
        <button type="button" class="mg-control mg-button quiet" onClick={() => void save().catch((error: Error) => app.toasts.add(error.message, { kind: 'error' }))}>
          Save as a file
        </button>
      </div>
    </div>
  );
}
