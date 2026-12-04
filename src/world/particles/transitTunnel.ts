/**
 * The particle tunnel for a flight: the same arc the camera flies (from the
 * departure waypoint, over the arc midpoint, to the destination waypoint),
 * sampled into a polyline. The hero swarm forms a tube around it, so the
 * visitor travels *through* their particles to the next station.
 */
import { CatmullRomCurve3, Vector3 } from 'three';
import { arcMidpoint, type V3 } from '../../lib/flightPath';
import { STATIONS, type StationId } from '../layout';
import type { ShapeRequest } from './SwarmRuntime';

const SAMPLES = 28;

export function tunnelShape(from: StationId, to: StationId): ShapeRequest {
  const a = [...STATIONS[from].camera.position] as V3;
  const b = [...STATIONS[to].camera.position] as V3;
  const curve = new CatmullRomCurve3([
    new Vector3(...a),
    new Vector3(...arcMidpoint(a, b)),
    new Vector3(...b),
  ]);
  const path: number[] = [];
  // Start a little past the departure point and stop short of the destination
  // camera, so particles don't sit right on the lens at either end.
  for (let i = 0; i <= SAMPLES; i++) {
    const p = curve.getPoint(0.06 + (i / SAMPLES) * 0.86);
    path.push(p.x, p.y - 0.4, p.z);
  }
  return {
    key: `tunnel:${from}>${to}`,
    spec: { kind: 'tube', path, radius: 2.8 },
    offset: [0, 0, 0],
  };
}
