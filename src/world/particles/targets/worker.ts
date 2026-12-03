/// <reference lib="webworker" />
/** Shape generation off the main thread: sampling + Morton sort of up to ~150k points. */
import { generate, type TargetRequest } from './shapes';

self.onmessage = (e: MessageEvent<{ id: number; req: TargetRequest }>) => {
  const { id, req } = e.data;
  const result = generate(req);
  (self as unknown as DedicatedWorkerGlobalScope).postMessage({ id, result }, [
    result.positions.buffer,
  ]);
};
