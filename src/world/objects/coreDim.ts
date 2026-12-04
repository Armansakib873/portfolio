import { Vector3 } from 'three';
import { CORE_POSITION } from '../events';

export const CORE_VEC = new Vector3(...CORE_POSITION);

/**
 * Brightness factor for the core and its glow: 1 near the core (hub), easing
 * down to 0.3 from the outer stations so it never competes with them.
 */
export function coreDim(distance: number): number {
  const t = Math.min(1, Math.max(0, (distance - 24) / 16));
  return 1 - 0.7 * t * t * (3 - 2 * t);
}
