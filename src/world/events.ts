/**
 * Tiny event bus for one-shot world events that many systems react to
 * (core pulse: core glow, particle shockwave, floor ripple, later sound).
 */
import type { Vec3 } from './layout';

export interface PulseEvent {
  origin: Vec3;
  /** 1 = normal click pulse. */
  strength: number;
}

type Listener = (e: PulseEvent) => void;
const listeners = new Set<Listener>();

export const CORE_POSITION: Vec3 = [0, 3, 0];

export function onPulse(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function emitPulse(strength = 1, origin: Vec3 = CORE_POSITION): void {
  for (const l of listeners) l({ origin, strength });
}
