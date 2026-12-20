// The worker rocketfactory's engine runs in, so that the page never waits for it. It is told a recipe's steps and answers each as it is
// done. The engine is another for each recipe: a step never finds what an earlier try left.

import type { Done, Engine } from './cook.ts';
import { cook } from './cook.ts';
import type { Command, Step } from './recipe.ts';

export type ToWorker = { run: number; steps: readonly Step[] };
export type FromWorker = { commands: readonly Command[]; engine: string | null } | { none: string } | { run: number; done: Done } | { run: number; over: true; stopped?: string };

interface Module {
  default(): Promise<unknown>;
  Engine: new (kept: number) => Engine;
  manifest(): string;
}
const page = self as unknown as { postMessage(said: FromWorker, over?: Transferable[]): void; onmessage: ((event: { data: ToWorker }) => void) | null };

/** Tiles of the picture the engine keeps made: those of every size of the largest shown, and some. */
const KEPT = 512;
/** What it offers beyond this worker's reach: a file's writing out, and sound, which is mixed elsewhere. */
const ELSEWHERE = /^(audio\.|raster\.document\.export$)/;

const module = (async () => {
  const at: string = new URL('./rocketfactory_wasm.js', self.location.href).href;
  const made = (await import(at)) as Module;
  await made.default();
  return made;
})();
/** The build, as the commit it was made from, which stands in a file beside it. */
const build = fetch(new URL('./from', self.location.href)).then(async (one) => (one.ok ? /^[0-9a-f]{7,40}$/.exec((await one.text()).trim())?.[0].slice(0, 7) ?? null : null)).catch(() => null);
Promise.all([module, build]).then(
  ([made, engine]) => page.postMessage({ engine, commands: (JSON.parse(made.manifest()) as { handle: Command[] }).handle.filter((one) => !ELSEWHERE.test(one.id)) }),
  (error: Error) => page.postMessage({ none: error.message }),
);

page.onmessage = async ({ data: { run, steps } }) => {
  const made = await module.catch(() => null);
  if (!made) return;
  let engine: Engine | null = null;
  try {
    engine = new made.Engine(KEPT);
    cook(engine, steps, (done) => page.postMessage({ run, done }, done.picture ? [done.picture.data] : []));
    page.postMessage({ run, over: true });
  } catch (error) {
    // It stopped inside itself: what it held is lost, and the page starts another.
    page.postMessage({ run, over: true, stopped: (error as Error).message });
    return;
  }
  engine.free();
};
