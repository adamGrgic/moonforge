import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { ToolPack } from './toolpacks.ts';
import { askedOf, offerOf, ToolPacks } from './toolpacks.ts';

/** The CUDA pack as the server says it, from the file that ships, which holds besides what the server alone reads. */
const shipped = JSON.parse(readFileSync(new URL('../packs/cuda.json', import.meta.url), 'utf8')) as ToolPack & { files: { url: string; size: number }[]; needs: { missing: string } };
const size = shipped.files.reduce((all, one) => all + one.size, 0);
const cuda = (more: Partial<ToolPack>): ToolPack => ({ ...shipped, size, host: 'developer.download.nvidia.com', state: 'offered', ...more });

test('with an NVIDIA driver and no compiler, CUDA is offered with what is downloaded, from whom, how large, and NVIDIA’s licence', () => {
  const offered = offerOf(cuda({}));
  assert.equal(offered.press?.label, 'Install CUDA for your graphics card');
  assert.equal(offered.press?.does, 'install');
  assert.equal(
    offered.says,
    "CUDA's lessons run in the page here, which stands in for the card. With NVIDIA's CUDA compiler they are built and run on your graphics card. It downloads 82.8 MB from NVIDIA: NVIDIA's CUDA compiler, nvcc, with its runtime and the headers a lesson is built with, version 13.3.1, kept in Moonforge's own folder. Nothing is downloaded until you press.",
  );
  assert.equal(offered.licence?.name, 'NVIDIA CUDA Toolkit End User License Agreement');
  assert.equal(offered.licence?.url, 'https://docs.nvidia.com/cuda/eula/index.html');
  const asked = askedOf(cuda({}));
  assert.equal(asked.title, 'Install CUDA for your graphics card?');
  assert.equal(asked.does, 'Accept and install');
  assert.match(asked.says, /^NVIDIA's CUDA compiler, nvcc, .* version 13\.3\.1: 82\.8 MB from NVIDIA\. It is NVIDIA's, under the CUDA Toolkit End User License Agreement\. Installing it is accepting that agreement.* Its words are at https:\/\/docs\.nvidia\.com\/cuda\/eula\/index\.html\.$/);
});

test('with no NVIDIA driver the offer says so, and offers nothing to press', () => {
  const offered = offerOf(cuda({ state: 'unavailable', why: shipped.needs.missing }));
  assert.equal(offered.says, "No NVIDIA driver is on this computer, so CUDA's lessons run in the page, which stands in for the card, and there is nothing to install for them here.");
  assert.equal(offered.press, null);
  assert.equal(offered.licence, null);
});

test('installed, it says so with the room it takes, and offers Remove', () => {
  const offered = offerOf(cuda({ state: 'installed', room: 311_414_666 }));
  assert.equal(offered.says, "CUDA for your graphics card is installed: NVIDIA's CUDA compiler, nvcc, with its runtime and the headers a lesson is built with, version 13.3.1, in Moonforge's own folder (311 MB).");
  assert.deepEqual(offered.press, { label: 'Remove', does: 'remove' });
});

test('while it is installed it says how far it has come, and a failure says why and offers Try again', () => {
  const fetching = offerOf(cuda({ state: 'installing', stage: 'fetching', got: 41_405_334, of: size }));
  assert.equal(fetching.says, 'Downloading from NVIDIA: 41.4 MB of 82.8 MB…');
  assert.equal(fetching.done, 0.5);
  assert.equal(fetching.press, null);
  assert.equal(offerOf(cuda({ state: 'installing', stage: 'checking' })).says, 'Checking that each file is what NVIDIA says it is…');
  const failed = offerOf(cuda({ failed: { code: 1021, says: 'x.tar.xz is not what its maker says it is. Nothing of it was kept.' } }));
  assert.equal(failed.says, 'x.tar.xz is not what its maker says it is. Nothing of it was kept. (error 1021)');
  assert.deepEqual(failed.press, { label: 'Try again', does: 'install' });
});

test('nothing is asked of the server to install until the person accepted, and what can be run is asked again once it is installed', async () => {
  const asked: [string, string, unknown][] = [];
  let state: ToolPack['state'] = 'offered';
  const call = <T>(method: string, path: string, body?: unknown): Promise<T> => {
    asked.push([method, path, body]);
    if (path === '/packs') return Promise.resolve({ packs: [cuda({ state })] } as T);
    // Asked to, it begins: it is installed by the next look.
    const now = path === '/packs/install' ? 'installing' : 'offered';
    state = path === '/packs/install' ? 'installed' : 'offered';
    return Promise.resolve(cuda({ state: now }) as T);
  };
  let accept = false;
  const said: string[] = [];
  const packs = new ToolPacks(call, ({ says }) => (said.push(says), Promise.resolve(accept)));
  let changed = 0;
  packs.changed = () => void changed++;
  await packs.load();
  assert.equal(packs.forLanguage('cuda')?.id, 'cuda');
  assert.equal(packs.forLanguage('python'), null);
  assert.equal(await packs.install('cuda'), false);
  assert.deepEqual(asked.map(([, path]) => path), ['/packs'], 'turned down, nothing is sent');
  accept = true;
  assert.equal(await packs.install('cuda'), true);
  assert.deepEqual(asked[1], ['POST', '/packs/install', { id: 'cuda', accepted: true }]);
  await packs.load();
  assert.equal(changed, 1, 'once it is installed, whether a lesson can be run on the card is asked again');
  assert.equal(await packs.remove('cuda'), true);
  assert.match(said.at(-1)!, /^Its lessons run as they did before it was installed\. .* is freed/, 'true of a language that runs in the page, and of one that does not');
  assert.equal(changed, 2);
});
