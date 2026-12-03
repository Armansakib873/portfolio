/** Promise API over the targets worker, with a cache per (shape, count). */
import type { TargetRequest, TargetResult } from './shapes';

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, (r: TargetResult) => void>();
const cache = new Map<string, Promise<TargetResult>>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; result: TargetResult }>) => {
      pending.get(e.data.id)?.(e.data.result);
      pending.delete(e.data.id);
    };
  }
  return worker;
}

export function requestTargets(req: TargetRequest): Promise<TargetResult> {
  const key = `${req.key}|${req.count}|${req.offset.join(',')}`;
  let hit = cache.get(key);
  if (!hit) {
    hit = new Promise<TargetResult>((resolve) => {
      const id = nextId++;
      pending.set(id, resolve);
      getWorker().postMessage({ id, req });
    });
    cache.set(key, hit);
  }
  return hit;
}
