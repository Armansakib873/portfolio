/**
 * Camera flight path between two waypoints: a 3-point arc whose middle is
 * pushed away from the core and lifted, so the camera swings around the core
 * instead of flying through it. Pure math (tuples) so it is unit-testable.
 */
export type V3 = [number, number, number];

/** Keep the arc's midpoint at least this far from the core (horizontal distance). */
export const MIN_ARC_RADIUS = 28;
export const ARC_LIFT = 7;

export function arcMidpoint(from: V3, to: V3): V3 {
  let mx = (from[0] + to[0]) / 2;
  let mz = (from[2] + to[2]) / 2;
  const my = Math.max(from[1], to[1]) + ARC_LIFT;
  let r = Math.hypot(mx, mz);
  if (r < 1e-3) {
    // Directly opposite stations: swing out perpendicular to the flight line.
    const dx = to[0] - from[0];
    const dz = to[2] - from[2];
    const len = Math.hypot(dx, dz) || 1;
    mx = -dz / len;
    mz = dx / len;
    r = 1;
  }
  const scale = Math.max(r, MIN_ARC_RADIUS) / r;
  return [mx * scale, my, mz * scale];
}

/** Flight duration in seconds, scaled by distance (plan 6.5: 1.6–2.4 s). */
export function flightDuration(from: V3, to: V3): number {
  const d = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  return Math.min(2.4, Math.max(1.6, 1.4 + d / 60));
}
