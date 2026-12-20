// The graphics card as the page can reach it, opened when it is first wanted and kept until it is lost.

import { openGpuDevice } from '../../moonglass/src/gpu/webgpu.ts';
import type { Opens } from './compute.ts';

let held: ReturnType<Opens> | null = null;

export const card: Opens = () =>
  (held ??= (async () => {
    const said = await openGpuDevice();
    if (!('opened' in said)) {
      held = null;
      throw new Error('This window cannot reach a graphics card for computing: it needs WebGPU. The lessons with pictures work all the same.');
    }
    const { adapter, device } = said.opened;
    void device.lost.then(() => (held = null));
    const { description, device: name, vendor, architecture } = adapter.info ?? {};
    return { device, name: description || name || [vendor, architecture].filter(Boolean).join(' ') || 'the graphics card' };
  })());
