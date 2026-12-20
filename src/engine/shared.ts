// One worker for many recipes: a notebook has several, and an engine of two megabytes is begun once. Each has what looks like a worker
// of its own; what it asks is done in its turn.

import type { FromWorker, ToWorker } from './worker.ts';

type Port = Worker & { onmessage: ((event: { data: FromWorker }) => void) | null };

export function sharedWorker(make: () => Worker): () => Worker {
  let real: Worker | null = null;
  let runs = 0;
  /** What was said to all, which one that comes later is told too. */
  let first: FromWorker | null = null;
  const ports = new Set<Port>();
  const asked = new Map<number, { port: Port; said: ToWorker }>();
  const begin = (): Worker => {
    if (real) return real;
    real = make();
    real.onmessage = ({ data }: MessageEvent<FromWorker>) => {
      if (!('run' in data)) {
        first = data;
        for (const port of ports) port.onmessage?.({ data } as MessageEvent);
        return;
      }
      const of = asked.get(data.run);
      if ('over' in data) asked.delete(data.run);
      of?.port.onmessage?.({ data: { ...data, run: of.said.run } } as MessageEvent);
    };
    real.onerror = (event) => ports.forEach((port) => port.onerror?.(event));
    return real;
  };
  return () => {
    const port = {
      onmessage: null,
      onerror: null,
      postMessage(said: ToWorker) {
        asked.set((runs += 1), { port: port as unknown as Port, said });
        begin().postMessage({ ...said, run: runs });
      },
      // It stopped inside itself: another is begun, and what the rest had asked is asked of that.
      terminate() {
        real?.terminate();
        real = null;
        for (const [run, { said }] of asked) begin().postMessage({ ...said, run });
      },
    } as unknown as Port;
    ports.add(port);
    queueMicrotask(() => first && port.onmessage?.({ data: first } as MessageEvent));
    return port;
  };
}
