// What is seen of a recipe: its lines and where in them we are, the picture after that step, what every step did, and the step itself
// as sliders. Whatever is changed here is changed in the recipe's own line, so that the recipe is always the whole of it.

import { useEffect, useMemo, useRef } from 'preact/hooks';
import type { MoonGlass } from '../../../moonglass/src/core/app.ts';
import { panel as controls } from '../../../moonglass/src/core/immediate.ts';
import { propertyGrid } from '../../../moonglass/src/core/props.ts';
import { CodeView, ColourField, Field, FigureTable, ImmediateView, PropertyView, TransportBar, useHeard } from '../../../moonglass/src/preact/index.ts';
import type { Bench } from '../bench.ts';
import { Big } from '../big.tsx';
import { Pointed } from '../panels.tsx';
import type { Command, Param } from './recipe.ts';
import { byHand, drawnAs, given, saying } from './recipe.ts';

const NONE = 'This part has no recipe. Add one under Projects, from ⋯.';

export function RecipeCode({ app, bench }: { app: MoonGlass; bench: Bench }) {
  useHeard(bench.listen);
  const { recipe, pointed, kitchen } = bench;
  const { step, now, problems, none, done } = kitchen;
  if (!recipe) return <p class="mf-none">{NONE}</p>;
  const says = none ? `rocketfactory’s engine is not here, so nothing is run. ${none}` : problems.length && kitchen.play.at === done.length ? `The picture is as far as it got: line ${problems[0]!.line} is marked.` : step && now ? `${kitchen.command(step.id)?.title ?? step.id}: ${now.said}` : done.length ? 'Nothing is done yet.' : bench.codeOf(recipe.id).trim() ? 'Opening…' : 'Nothing is written yet. Write a step, or add one under This step.';
  return (
    <div class="mf-code" data-mf-lang="recipe" data-writes={recipe.id}>
      <div class="mf-run">
        <TransportBar model={kitchen.play.transport} app={app} label="The recipe" />
        <p class="mf-says" role="status" data-failed={none || problems.length ? '' : undefined}>
          {says}
        </p>
        <Pointed bench={bench} in="recipe" />
      </div>
      <CodeView key={recipe.id} look="page" label={recipe.name} editable text={bench.codeOf(recipe.id)} onChange={(text) => bench.write(recipe.id, text)} problems={[...problems]} marks={[...(pointed && bench.code?.id === recipe.id ? [{ line: pointed.line, says: pointed.says, tone: 2 }] : []), ...(step ? [{ line: step.line, says: 'The picture is after this line' }] : [])]} />
    </div>
  );
}

/** A stroke, a box or an outline is as much as a hand gives in one go; the places nearer than this are one. */
const APART = 5;
const SAYS = { stroke: 'Draw on the picture to give this stroke its path.', box: 'Drag on the picture to say what is selected.', outline: 'Draw round what is to be selected.', spot: 'Press on the picture to say where.' } as const;

export function EnginePicture({ app, bench }: { app: MoonGlass; bench: Bench }) {
  useHeard(bench.listen);
  const canvas = useRef<HTMLCanvasElement>(null);
  const places = useRef<[number, number][] | null>(null);
  const { recipe, kitchen } = bench;
  const { now, step, none } = kitchen;
  const picture = now?.picture ?? null;
  useEffect(() => {
    const at = canvas.current;
    if (!at || !picture) return;
    [at.width, at.height] = [picture.width, picture.height];
    at.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(picture.data), picture.width, picture.height), 0, 0);
  }, [picture]);
  if (!recipe) return <p class="mf-none">{NONE}</p>;
  if (!now || !picture) return <p class="mf-none">{none ? `rocketfactory’s engine is not here. ${none}` : kitchen.problems.length ? 'There is no picture yet: mend the marked line.' : 'Nothing is done yet. Go a step forward.'}</p>;
  const how = step && byHand(step.id);
  const at = (event: PointerEvent): [number, number] => {
    const box = canvas.current!.getBoundingClientRect();
    return [((event.clientX - box.left) / box.width) * now.width, ((event.clientY - box.top) / box.height) * now.height];
  };
  const write = () => {
    const values = how && places.current && drawnAs(how, places.current);
    if (values && step) bench.write(recipe.id, saying(bench.codeOf(recipe.id), step.line, values));
  };
  return (
    <Big
      said={how ? SAYS[how] : `${now.width} × ${now.height}`}
      inFull={{ said: <TransportBar model={kitchen.play.transport} app={app} label="The recipe" />, side: <ThisStep app={app} bench={bench} alone /> }}
    >
      <div class="mf-canvas">
      <div
        class="mf-sheet"
        data-hand={how ?? undefined}
        style={{ aspectRatio: `${now.width} / ${now.height}`, '--mf-wide': now.width / now.height }}
        onPointerDown={(event) => {
          if (!how || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          places.current = [at(event)];
          if (how === 'spot') write();
        }}
        onPointerMove={(event) => {
          const all = places.current;
          if (!all) return;
          const [x, y] = at(event);
          const last = all.at(-1)!;
          if (Math.hypot(x - last[0], y - last[1]) < APART) return;
          all.push([x, y]);
          write();
        }}
        onPointerUp={() => (places.current = null)}
        onPointerCancel={() => (places.current = null)}
      >
        <canvas ref={canvas} role="img" aria-label={`The picture after step ${kitchen.play.at}: ${now.said}`} />
        {now.selected && (
          <svg viewBox={`0 0 ${now.width} ${now.height}`} aria-hidden="true">
            <path d={now.selected} />
            <path d={now.selected} class="is-over" />
          </svg>
        )}
      </div>
      </div>
    </Big>
  );
}

const ms = (value: unknown) => ((value as number) < 10 ? (value as number).toFixed(1) : String(Math.round(value as number)));

export function Steps({ bench }: { bench: Bench }) {
  useHeard(bench.listen);
  const { recipe, kitchen } = bench;
  const { done, steps, now } = kitchen;
  if (!recipe) return <p class="mf-none">{NONE}</p>;
  if (!done.length) return <p class="mf-none">There is nothing to show until a step is done.</p>;
  return (
    <div class="mf-see">
      <FigureTable
        label="What every step did"
        rowsAs="middle"
        keyOf={(row) => String(row.at)}
        columns={[
          { key: 'at', name: 'Step', numeric: true, said: (value) => ((value as number) === kitchen.play.at ? <strong>{String(value)}</strong> : String(value)) },
          {
            key: 'what',
            name: 'What it did',
            said: (value, row) => (
              <button type="button" class="mf-step" aria-current={row.at === kitchen.play.at ? 'step' : undefined} onClick={() => kitchen.play.transport.timeline!.seek(row.at as number, true)}>
                {String(value)}
              </button>
            ),
          },
          { key: 'took', name: 'ms', numeric: true, said: ms },
          { key: 'made', name: 'Picture', numeric: true, said: ms, quiet: () => true },
        ]}
        rows={done.map((one, at) => ({ at: at + 1, what: kitchen.command(steps[at]?.id)?.title ?? steps[at]?.id ?? '', took: one.took, made: one.made }))}
      />
      {now && now.layers.length > 0 && (
        <FigureTable
          label="Layers after it, the top one first"
          rowsAs="middle"
          keyOf={(row) => String(row.id)}
          columns={[
            { key: 'name', name: 'Layer', said: (value, row) => (row.id === now.active ? <strong>{String(value)}</strong> : String(value)) },
            { key: 'id', name: 'Number', numeric: true, quiet: () => true },
            { key: 'blend', name: 'Blend' },
            { key: 'opacity', name: 'Opacity', numeric: true, said: (value) => (value as number).toFixed(2) },
          ]}
          rows={now.layers.map(({ id, name, blend, opacity }) => ({ id, name, blend, opacity }))}
        />
      )}
    </div>
  );
}

const hex = (rgba: readonly number[]) => `#${rgba.slice(0, 3).map((one) => Math.round(Math.max(0, Math.min(1, one)) * 255).toString(16).padStart(2, '0')).join('')}`;
/** Numbers that name something or are counted, and are typed: between two of them there is nothing to see. */
const TYPED = /^(layer|seed|width|height)$/;
/** A slider goes as far as anybody goes by hand; the line itself takes the rest. */
const reach = ({ name, min = 0, max = 1 }: Param, size: { width: number; height: number }): [number, number] => {
  const [wide, tall] = [size.width, size.height];
  if (/^(x|x0|x1|cx)$/.test(name)) return [0, wide];
  if (/^(y|y0|y1|cy)$/.test(name)) return [0, tall];
  if (name === 'dx' || name === 'dy') return name === 'dx' ? [-wide, wide] : [-tall, tall];
  if (name === 'sx' || name === 'sy') return [-4, 4];
  return [min, name === 'radius' ? Math.min(max, Math.max(wide, tall) / 4) : name === 'gamma' ? 4 : max];
};

/** What a step's line says now, or as usual. */
const saysOf = (line: string, one: Param): number | boolean | string => {
  const said = given(line, one.name);
  if (one.type === 'scalar') return Number(said ?? one.default);
  if (one.type === 'bool') return (said ?? String(one.default)) === 'true';
  if (one.type === 'colour') return said ?? hex(one.default as number[]);
  return said ?? (Array.isArray(one.default) ? (one.default as number[][]).map((at) => at.join(',')).join(';') : String(one.default));
};

/** A step's values as controls, each kept the same as its line: either is changed, and the other is. */
function Values({ bench, recipe, at, command, size, alone }: { bench: Bench; recipe: string; at: number; command: Command; size: { width: number; height: number }; alone: boolean }) {
  const line = bench.codeOf(recipe).split('\n')[at - 1] ?? '';
  const set = (name: string, value: string) => bench.write(recipe, saying(bench.codeOf(recipe), at, { [name]: value }));
  const by = (is: (one: Param) => boolean) => command.params.filter(is);
  const slid = by((one) => (one.type === 'scalar' && !TYPED.test(one.name)) || one.type === 'bool' || one.type === 'choice');
  const typed = by((one) => !slid.includes(one) && one.type !== 'colour');
  // What a control is at is the kit's to hold: it is told of each change of the line, and tells the line of each of its own.
  const panel = useMemo(() => {
    const made = controls(command.title, (ui) => {
      for (const one of slid) {
        if (one.type === 'bool') ui.toggle(one.label, one.default as boolean);
        else if (one.type === 'choice') ui.choice(one.label, one.of ?? [], String(one.default));
        else ui.slider(one.label, ...reach(one, size), { step: one.step ?? 0.01, init: one.default as number, reset: one.default as number });
      }
    });
    made.state.listen(() => {
      const now = bench.codeOf(recipe).split('\n')[at - 1] ?? '';
      const other = slid.find((one) => made.state.has(one.label) && made.state.get(one.label, null) !== saysOf(now, one));
      if (other) set(other.name, String(made.state.get(other.label, '')));
    });
    return made;
  }, [recipe, at, command.id, size.width, size.height]);
  for (const one of slid) panel.state.init(one.label, saysOf(line, one));
  useEffect(() => {
    for (const one of slid) panel.state.set(one.label, saysOf(line, one));
  }, [line, panel]);
  return (
    <>
      {by((one) => one.type === 'colour').map((one) => (
        <Field key={one.name} label={one.label}>
          {alone ? (
            <input type="color" class="mg-control" aria-label={one.label} value={String(saysOf(line, one))} onInput={(event) => set(one.name, event.currentTarget.value)} />
          ) : (
            <ColourField label={one.label} value={String(saysOf(line, one))} onChange={(value) => /^#[0-9a-f]{6}$/i.test(value) && set(one.name, value.toLowerCase())} />
          )}
        </Field>
      ))}
      {slid.length > 0 && <ImmediateView panel={panel} />}
      {typed.length > 0 && (
        <PropertyView
          grid={propertyGrid(`${command.title}, typed`, (g) => {
            for (const one of typed) {
              if (one.type === 'scalar') g.number(one.label, () => saysOf(line, one) as number, (value) => set(one.name, String(Math.round(value))), { min: one.min, max: one.max, step: 1 });
              else g.text(one.label, () => String(saysOf(line, one)), (value) => value.trim() && set(one.name, value.replace(/\s+/g, '')));
            }
          })}
        />
      )}
      {!command.params.length && <p>There is nothing to set about this one.</p>}
    </>
  );
}

/** `alone`: on the whole screen, over which nothing that is not in it can be opened, such as a menu. */
export function ThisStep({ app, bench, alone = false }: { app: MoonGlass; bench: Bench; alone?: boolean }) {
  useHeard(bench.listen);
  const { recipe, kitchen } = bench;
  const { step, now } = kitchen;
  const command = kitchen.command(step?.id);
  if (!recipe) return <p class="mf-none">{NONE}</p>;
  return (
    <div class="mf-tune" data-writes={recipe.id}>
      <div class="mf-projects-head">
        <span>{step && command ? `Step ${kitchen.play.at}: ${command.title}` : 'Before the first step'}</span>
        {!alone && (
          <button
            type="button"
            class="mg-control mg-button quiet"
            aria-haspopup="menu"
            onClick={(event) => {
              const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
              app.menus.show('commands', { left, top, width, height }, null, event.currentTarget.matches(':focus-visible'), { from: event.currentTarget });
            }}
          >
            Add a step
          </button>
        )}
      </div>
      {step && command && (
        <>
          <p>{command.summary}</p>
          <Values key={`${recipe.id}:${step.line}:${command.id}`} bench={bench} recipe={recipe.id} at={step.line} command={command} size={now ?? { width: 1024, height: 768 }} alone={alone} />
        </>
      )}
    </div>
  );
}
