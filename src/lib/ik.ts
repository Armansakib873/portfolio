/**
 * Analytic IK for a 3-joint robotic arm: base yaw (turntable) + a two-bone
 * chain (shoulder pitch, elbow bend) in the vertical plane that contains the
 * target. Closed-form via the law of cosines: exact, cheap and deterministic,
 * which suits mechanical arms better than iterative FABRIK.
 *
 * Conventions (arm-local, before yaw): +X = horizontal reach, +Y = up.
 * - yaw rotates the arm around world Y so local +X points at the target.
 *   A rotation θ around Y maps (1,0,0) to (cos θ, 0, −sin θ), so θ = atan2(−dz, dx).
 * - shoulder: upper-arm angle above horizontal.
 * - elbow: bend of the forearm *downward* relative to the upper arm, so the
 *   forearm's global angle is (shoulder − elbow). Elbow-up configuration.
 */
export interface ArmDims {
  /** Shoulder pivot height above the base. */
  shoulderHeight: number;
  upper: number;
  fore: number;
}

export interface ArmPose {
  yaw: number;
  shoulder: number;
  elbow: number;
  /** False when the target was out of reach and got clamped. */
  reached: boolean;
}

export const LIMITS = {
  shoulder: [-0.35, 2.6] as const,
  elbow: [0.05, 2.9] as const,
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Solve for a target given relative to the arm base (world axes). */
export function solveArm(dims: ArmDims, dx: number, dy: number, dz: number): ArmPose {
  const { upper: L1, fore: L2 } = dims;
  const yaw = Math.atan2(-dz, dx);
  const r = Math.hypot(dx, dz);
  const h = dy - dims.shoulderHeight;
  const raw = Math.hypot(r, h);
  // Keep the triangle valid: never fully straight, never folded flat.
  const minD = Math.abs(L1 - L2) + 1e-3;
  const maxD = L1 + L2 - 1e-3;
  const d = clamp(raw, minD, maxD);

  // Law of cosines. Inner angle at the elbow, then the shoulder offset.
  const cosElbow = clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1);
  const cosShoulder = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  let elbow = Math.PI - Math.acos(cosElbow);
  let shoulder = Math.atan2(h, r) + Math.acos(cosShoulder);

  const s = clamp(shoulder, LIMITS.shoulder[0], LIMITS.shoulder[1]);
  const e = clamp(elbow, LIMITS.elbow[0], LIMITS.elbow[1]);
  const limited = s !== shoulder || e !== elbow;
  shoulder = s;
  elbow = e;
  return { yaw, shoulder, elbow, reached: raw >= minD && raw <= maxD && !limited };
}

/** Forward kinematics: tool tip relative to the arm base (world axes). */
export function forwardArm(dims: ArmDims, pose: ArmPose): [number, number, number] {
  const fa = pose.shoulder - pose.elbow;
  const x = Math.cos(pose.shoulder) * dims.upper + Math.cos(fa) * dims.fore;
  const y = dims.shoulderHeight + Math.sin(pose.shoulder) * dims.upper + Math.sin(fa) * dims.fore;
  // Rotate local +X by yaw around Y.
  return [Math.cos(pose.yaw) * x, y, -Math.sin(pose.yaw) * x];
}

/** Shortest signed angle from a to b, in (−π, π]. */
export function angleDelta(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}
