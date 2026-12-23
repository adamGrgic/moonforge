// Settings: what a person chooses once and forgets, a line each, kept in this browser. Animations first, since whoever wants
// them off wants it soon.

import type { ComponentChildren } from 'preact';
import type { MoonGlass } from '../../moonglass/src/core/app.ts';
import type { Kept } from '../../moonglass/src/core/kept.ts';
import { AppearanceSwitch, Segmented, useHeard } from '../../moonglass/src/preact/index.ts';
import type { Bench } from './bench.ts';
import type { SkyId } from './skies.ts';
import { SKIES } from './skies.ts';

const CHOICES = ['on', 'off', 'system'] as const;
type Motion = (typeof CHOICES)[number];
const NAMES: Readonly<Record<Motion, string>> = { on: 'On', off: 'Off', system: 'Follow the system' };

/** Wears the choice kept, and hands back how it is changed: everything that moves by itself goes with it, at once. */
export function keptMotion(app: MoonGlass, kept: Kept, moved: (moves: boolean) => void): (choice: Motion) => void {
  const wear = (choice: Motion) => {
    app.setMotion(choice);
    moved(document.documentElement.dataset.motion !== 'calm');
  };
  const was = kept.read('moonforge.motion');
  wear(CHOICES.find((one) => one === was) ?? 'system');
  return (choice) => {
    kept.write('moonforge.motion', choice);
    wear(choice);
  };
}

function Line({ name, says, children }: { name: string; says: string; children: ComponentChildren }) {
  return (
    <div class="mf-setting">
      <div>
        <p class="mf-setting-name">{name}</p>
        <p class="mf-setting-says">{says}</p>
      </div>
      {children}
    </div>
  );
}

const FREELY = ['on', 'off'] as const;
const FREE_NAMES: Readonly<Record<(typeof FREELY)[number], string>> = { on: 'On', off: 'Off: it asks first' };

export function Settings({ app, bench, sky, onMotion, onSky, free, onFree }: { app: MoonGlass; bench: Bench; sky: () => SkyId; onMotion: (choice: Motion) => void; onSky: (id: SkyId) => void; free: () => boolean; onFree: (on: boolean) => void }) {
  useHeard((heard) => app.listen(heard));
  useHeard(bench.listen);
  return (
    <div class="mf-settings">
      <Line name="Animations" says="The sky behind, and everything that slides or fades.">
        <Segmented label="Animations" options={CHOICES} value={app.motion} onChange={onMotion} names={NAMES} />
      </Line>
      <Line name="Background" says="What lies behind the bench.">
        <Segmented label="Background" options={SKIES.map((one) => one.id)} value={sky()} onChange={onSky} names={Object.fromEntries(SKIES.map((one) => [one.id, one.name])) as Record<SkyId, string>} />
      </Line>
      <Line name="Light or dark" says="Night or day, or as your computer is set.">
        <AppearanceSwitch app={app} />
      </Line>
      <Line name="The agent changes things without asking" says="What it writes, renames, moves or deletes is done at once, and you can undo it. Off, it asks you first.">
        <Segmented label="The agent changes things without asking" options={FREELY} value={free() ? 'on' : 'off'} onChange={(one) => onFree(one === 'on')} names={FREE_NAMES} />
      </Line>
    </div>
  );
}
