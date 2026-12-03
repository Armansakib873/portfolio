/**
 * Phase 2 demo sequence: cloud → sphere → cube → name → torus → icosahedron.
 * Later phases replace this with station-driven shapes.
 */
import { profile } from '../../content/profile';
import type { ShapeRequest } from './SwarmRuntime';
import { rasterizeText } from './targets/raster';

export const SWARM_CENTER = [0, 4, 0] as const;

export const CLOUD: ShapeRequest = {
  key: 'cloud',
  spec: { kind: 'cloud', radius: 22 },
  offset: SWARM_CENTER,
};

export async function demoSequence(): Promise<{ shape: ShapeRequest; hold: number }[]> {
  const name = profile.shortName.toUpperCase();
  const text = await rasterizeText(name, 15);
  return [
    {
      shape: { key: 'sphere', spec: { kind: 'sphere', radius: 3.4 }, offset: SWARM_CENTER },
      hold: 4,
    },
    { shape: { key: 'cube', spec: { kind: 'cube', size: 5 }, offset: SWARM_CENTER }, hold: 4 },
    {
      shape: {
        key: `text:${name}`,
        spec: { kind: 'points2d', points: text.points, pixel: text.pixel, depth: 0.35 },
        offset: [0, 4.6, 5],
      },
      hold: 6,
    },
    {
      shape: {
        key: 'torus',
        spec: { kind: 'torus', radius: 3.4, tube: 1.1 },
        offset: SWARM_CENTER,
      },
      hold: 4,
    },
    {
      shape: { key: 'ico', spec: { kind: 'icosahedron', radius: 4 }, offset: SWARM_CENTER },
      hold: 4,
    },
  ];
}
