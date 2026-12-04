import { describe, expect, it } from 'vitest';
import { mortonCode, mortonSort } from '../../src/world/particles/targets/morton';
import { generate, type ShapeSpec } from '../../src/world/particles/targets/shapes';

const specs: ShapeSpec[] = [
  { kind: 'cloud', radius: 10 },
  { kind: 'sphere', radius: 3 },
  { kind: 'cube', size: 4 },
  { kind: 'torus', radius: 3, tube: 1 },
  { kind: 'icosahedron', radius: 4 },
  { kind: 'atom', radius: 3 },
  { kind: 'grid', size: 4 },
  { kind: 'helix', radius: 2.5, height: 6, turns: 1.5 },
  { kind: 'tube', path: [0, 3, 0, 10, 6, 0, 20, 3, 5], radius: 2 },
  { kind: 'points2d', points: new Float32Array([0, 0, 1, 1, -1, 2]), pixel: 0.1, depth: 0.2 },
];

describe('shape generators', () => {
  for (const spec of specs) {
    it(`${spec.kind}: exact count, finite, offset applied, w = 1`, () => {
      const count = 64 * 64;
      const { positions, boundsY } = generate({ key: spec.kind, spec, count, offset: [0, 5, 0] });
      expect(positions.length).toBe(count * 4);
      for (let i = 0; i < count; i++) {
        expect(Number.isFinite(positions[i * 4]!)).toBe(true);
        expect(positions[i * 4 + 3]).toBe(1);
      }
      expect(boundsY[0]).toBeLessThanOrEqual(boundsY[1]);
      expect((boundsY[0] + boundsY[1]) / 2).toBeGreaterThan(2);
    });
  }

  it('is deterministic for the same seed', () => {
    const req = { key: 'c', spec: specs[2]!, count: 256, offset: [0, 0, 0] as const };
    expect(generate(req).positions).toEqual(generate(req).positions);
  });

  it('sphere points lie on the shells', () => {
    const { positions } = generate({
      key: 's',
      spec: { kind: 'sphere', radius: 3 },
      count: 500,
      offset: [0, 0, 0],
    });
    for (let i = 0; i < 500; i++) {
      const r = Math.hypot(positions[i * 4]!, positions[i * 4 + 1]!, positions[i * 4 + 2]!);
      expect(Math.min(Math.abs(r - 3), Math.abs(r - 1.65))).toBeLessThan(1e-4);
    }
  });
});

describe('morton order', () => {
  it('interleaves bits x,y,z from most significant', () => {
    expect(mortonCode(0, 0, 0)).toBe(0);
    expect(mortonCode(0, 0, 1)).toBe(1);
    expect(mortonCode(0, 1, 0)).toBe(2);
    expect(mortonCode(1, 0, 0)).toBe(4);
    expect(mortonCode(1023, 1023, 1023)).toBe(2 ** 30 - 1);
  });

  it('keeps every point and puts near points next to each other', () => {
    const xyz = new Float32Array([9, 9, 9, 0, 0, 0, 9.1, 9, 9, 0.1, 0, 0]);
    const out = Array.from(mortonSort(xyz));
    expect(out.slice(0, 6)).toEqual([0, 0, 0, Math.fround(0.1), 0, 0]);
    expect(out.slice(6)).toEqual([9, 9, 9, Math.fround(9.1), 9, 9]);
  });
});
