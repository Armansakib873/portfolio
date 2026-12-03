/**
 * Boot benchmark: while the boot log runs, the live world renders at the
 * guessed tier and we time frames. Measured frame time is a better tier signal
 * than guessing from the GPU name. Vsync caps frame time at ~16.7 ms, so the
 * benchmark can only reliably step DOWN; stepping up comes from the GPU guess.
 */
import type { Tier } from './device';
import { KEYS, storage } from './storage';

export const WARMUP_FRAMES = 10;
export const SAMPLE_FRAMES = 45;

export function median(xs: number[]): number {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/**
 * @returns the tier to use, or null when the measurement is unreliable
 * (tab hidden / window occluded: the browser throttles frames heavily).
 */
export function decideTier(current: Tier, frameMs: number[]): Tier | null {
  if (frameMs.length < SAMPLE_FRAMES / 2 || frameMs.some((ms) => ms > 250)) return null;
  const ms = median(frameMs);
  if (current === 'high' && ms > 19) return 'medium';
  if (current === 'medium' && ms > 26) return 'low';
  return current;
}

interface Cached {
  gpu: string;
  tier: Tier;
}

export function cachedTier(gpu: string): Tier | null {
  try {
    const c = JSON.parse(storage.get(KEYS.bench) ?? 'null') as Cached | null;
    return c && c.gpu === gpu ? c.tier : null;
  } catch {
    return null;
  }
}

export function cacheTier(gpu: string, tier: Tier): void {
  storage.set(KEYS.bench, JSON.stringify({ gpu, tier } satisfies Cached));
}
