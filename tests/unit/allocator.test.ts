import { describe, expect, it } from 'vitest';
import { allocate, GROUP_IDS, MAX_GROUPS } from '../../src/world/particles/allocator';

describe('particle pool allocator', () => {
  for (const total of [128 * 128, 256 * 256, 384 * 384, 7]) {
    it(`slices of ${total} are contiguous and cover the pool exactly`, () => {
      const slices = allocate(total);
      expect(slices.map((s) => s.id)).toEqual([...GROUP_IDS]);
      let next = 0;
      for (const s of slices) {
        expect(s.start).toBe(next);
        expect(s.count).toBeGreaterThanOrEqual(0);
        next += s.count;
      }
      expect(next).toBe(total);
    });
  }

  it('fits the shader uniform arrays', () => {
    expect(GROUP_IDS.length).toBeLessThanOrEqual(MAX_GROUPS);
  });
});
