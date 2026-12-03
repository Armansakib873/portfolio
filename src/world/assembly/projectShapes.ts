/** Project → particle target shape at the Assembly Line (driven by `buildShape`). */
import type { Project } from '../../content/schema';
import { STATIONS } from '../layout';
import type { ShapeRequest } from '../particles/SwarmRuntime';
import { rasterizeText } from '../particles/targets/raster';

export const BUILD_HEIGHT = 4.2;

export interface ProjectShape {
  shape: ShapeRequest;
  radius: number;
  halfHeight: number;
}

export function buildCenter(): [number, number, number] {
  const [x, , z] = STATIONS.assembly.position;
  return [x, BUILD_HEIGHT, z];
}

export async function projectShape(p: Project): Promise<ProjectShape> {
  const offset = buildCenter();
  const key = `project:${p.slug}`;
  const b = p.buildShape;
  if (b.kind === 'primitive') {
    switch (b.shape) {
      case 'cube':
        return {
          shape: { key, spec: { kind: 'cube', size: 3.4 }, offset },
          radius: 2.1,
          halfHeight: 1.7,
        };
      case 'torus':
        return {
          shape: { key, spec: { kind: 'torus', radius: 2, tube: 0.7 }, offset },
          radius: 2.7,
          halfHeight: 0.7,
        };
      case 'icosahedron':
        return {
          shape: { key, spec: { kind: 'icosahedron', radius: 2.5 }, offset },
          radius: 2.5,
          halfHeight: 2.2,
        };
      case 'sphere':
        return {
          shape: { key, spec: { kind: 'sphere', radius: 2.2 }, offset },
          radius: 2.2,
          halfHeight: 2.2,
        };
    }
  }
  if (b.kind === 'text') {
    const t = await rasterizeText(b.text, 4.6, '600 220px Orbitron');
    return {
      shape: {
        key,
        spec: { kind: 'points2d', points: t.points, pixel: t.pixel, depth: 0.7 },
        offset,
      },
      radius: 2.4,
      halfHeight: 1.1,
    };
  }
  // SVG logos and procedural generators arrive later; a sphere stands in.
  return {
    shape: { key, spec: { kind: 'sphere', radius: 2.2 }, offset },
    radius: 2.2,
    halfHeight: 2.2,
  };
}
