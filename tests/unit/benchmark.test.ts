import { describe, expect, it } from 'vitest';
import { decideTier, median, SAMPLE_FRAMES } from '../../src/lib/benchmark';

const frames = (ms: number, n = SAMPLE_FRAMES) => Array.from({ length: n }, () => ms);

describe('boot benchmark', () => {
  it('median handles odd and even lengths', () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBe(0);
  });

  it('keeps the tier when frames are at vsync speed', () => {
    expect(decideTier('medium', frames(16.7))).toBe('medium');
    expect(decideTier('high', frames(16.7))).toBe('high');
  });

  it('steps down when frames are slow', () => {
    expect(decideTier('high', frames(24))).toBe('medium');
    expect(decideTier('medium', frames(33))).toBe('low');
    expect(decideTier('low', frames(50))).toBe('low');
  });

  it('ignores a few spikes (median, not mean)', () => {
    const f = frames(16.7);
    f[0] = 120;
    f[1] = 90;
    expect(decideTier('medium', f)).toBe('medium');
  });

  it('refuses throttled or too-short measurements', () => {
    expect(decideTier('medium', [...frames(16.7), 1000])).toBeNull();
    expect(decideTier('medium', frames(16.7, 5))).toBeNull();
  });
});
