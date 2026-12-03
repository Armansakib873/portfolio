import { describe, expect, it } from 'vitest';
import { arcMidpoint, flightDuration, MIN_ARC_RADIUS, type V3 } from '../../src/lib/flightPath';
import { STATIONS, STATION_IDS } from '../../src/world/layout';

const cams = STATION_IDS.map((id) => [...STATIONS[id].camera.position] as V3);
const horiz = (p: V3) => Math.hypot(p[0], p[2]);

describe('camera flight path', () => {
  it('never routes the arc midpoint through the core', () => {
    for (const a of cams) {
      for (const b of cams) {
        if (a === b) continue;
        expect(horiz(arcMidpoint(a, b))).toBeGreaterThanOrEqual(MIN_ARC_RADIUS - 1e-9);
      }
    }
  });

  it('handles exactly opposite points (midpoint at the core)', () => {
    const m = arcMidpoint([44, 6, 0], [-44, 6, 0]);
    expect(horiz(m)).toBeCloseTo(MIN_ARC_RADIUS);
    expect(Number.isFinite(m[0]) && Number.isFinite(m[2])).toBe(true);
  });

  it('lifts the arc above both ends', () => {
    const m = arcMidpoint([44, 6, 0], [0, 6, 44]);
    expect(m[1]).toBeGreaterThan(6);
  });

  it('keeps durations within 1.6–2.4 s', () => {
    for (const a of cams) {
      for (const b of cams) {
        const d = flightDuration(a, b);
        expect(d).toBeGreaterThanOrEqual(1.6);
        expect(d).toBeLessThanOrEqual(2.4);
      }
    }
  });
});
