import { describe, expect, it } from 'vitest';
import { angleDelta, forwardArm, solveArm, type ArmDims } from '../../src/lib/ik';
import { springStep } from '../../src/lib/springs';

const dims: ArmDims = { shoulderHeight: 0.9, upper: 3.2, fore: 3 };

describe('two-bone arm IK', () => {
  const targets: [number, number, number][] = [
    [3, 3, 0],
    [0, 4, 3],
    [-2.5, 2, -2],
    [4, 1, 1.5],
    [1, 5.5, -1],
  ];
  for (const t of targets) {
    it(`reaches ${t.join(', ')} within 1e-3`, () => {
      const pose = solveArm(dims, ...t);
      expect(pose.reached).toBe(true);
      const p = forwardArm(dims, pose);
      expect(Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2])).toBeLessThan(1e-3);
    });
  }

  it('clamps unreachable targets without NaN and points toward them', () => {
    const pose = solveArm(dims, 50, 3, 0);
    expect(pose.reached).toBe(false);
    for (const v of [pose.yaw, pose.shoulder, pose.elbow]) expect(Number.isFinite(v)).toBe(true);
    const p = forwardArm(dims, pose);
    expect(p[0]).toBeGreaterThan(5); // stretched toward +X
  });

  it('handles a target straight above the shoulder and at the base', () => {
    const cases: [number, number, number][] = [
      [0, 7, 0],
      [0, 0, 0],
    ];
    for (const t of cases) {
      const pose = solveArm(dims, ...t);
      for (const v of [pose.yaw, pose.shoulder, pose.elbow]) expect(Number.isFinite(v)).toBe(true);
    }
  });

  it('wraps angle deltas the short way', () => {
    expect(angleDelta(3, -3)).toBeCloseTo(2 * Math.PI - 6);
    expect(angleDelta(-3, 3)).toBeCloseTo(6 - 2 * Math.PI);
    expect(angleDelta(0.5, 1)).toBeCloseTo(0.5);
  });
});

describe('critically damped spring', () => {
  it('converges without overshoot', () => {
    const s = { x: 0, v: 0 };
    let max = 0;
    for (let i = 0; i < 240; i++) {
      springStep(s, 1, 8, 1 / 60);
      max = Math.max(max, s.x);
    }
    expect(s.x).toBeCloseTo(1, 3);
    expect(max).toBeLessThanOrEqual(1 + 1e-9);
  });

  it('is frame-rate independent', () => {
    const a = { x: 0, v: 0 };
    const b = { x: 0, v: 0 };
    for (let i = 0; i < 60; i++) springStep(a, 1, 6, 1 / 60);
    for (let i = 0; i < 30; i++) springStep(b, 1, 6, 1 / 30);
    expect(a.x).toBeCloseTo(b.x, 6);
  });

  it('respects the max speed', () => {
    const s = { x: 0, v: 0 };
    springStep(s, 100, 20, 1 / 60, 2);
    expect(Math.abs(s.v)).toBeLessThanOrEqual(2);
    expect(s.x).toBeLessThanOrEqual(2 / 60 + 1e-9);
  });
});
