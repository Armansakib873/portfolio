/**
 * Named particle shapes per world moment. Each scene gives every particle
 * group a target shape; the director (useSwarmDirector) morphs between them.
 */
import { profile } from '../../content/profile';
import { CORE_POSITION } from '../events';
import { STATIONS, type StationId } from '../layout';
import type { GroupShapes, ShapeRequest } from './SwarmRuntime';
import { rasterizeText } from './targets/raster';

const [cx, cy, cz] = CORE_POSITION;

const dust: ShapeRequest = {
  key: 'dust',
  spec: { kind: 'cloud', radius: 42 },
  offset: [0, 9, 0],
};

/** Before the world is ready: one big turbulent cloud. */
export const BOOT_CLOUD: GroupShapes = {
  core: { key: 'boot-cloud', spec: { kind: 'cloud', radius: 22 }, offset: [cx, cy + 1, cz] },
  hero: { key: 'boot-cloud', spec: { kind: 'cloud', radius: 22 }, offset: [cx, cy + 1, cz] },
  ambient: dust,
};

/** Boot: the swarm compresses into the energy core. */
export const CORE_SEED: ShapeRequest = {
  key: 'core-seed',
  spec: { kind: 'sphere', radius: 0.85 },
  offset: CORE_POSITION,
};

/** Flat orbit ring around the core (spun by the shader). */
export const CORE_RING: ShapeRequest = {
  key: 'core-ring',
  spec: { kind: 'torus', radius: 4.3, tube: 0.12 },
  offset: CORE_POSITION,
};

export const AMBIENT_DUST = dust;

/** Hub: name + role formed from particles above the core. */
export async function heroIdentity(): Promise<ShapeRequest> {
  const name = profile.shortName.toUpperCase();
  const role = profile.role.toUpperCase();
  const [n, r] = await Promise.all([
    rasterizeText(name, 12, '600 180px Orbitron'),
    rasterizeText(role, 10.5, '400 110px "JetBrains Mono"'),
  ]);
  // Stack the two lines: name above, role below.
  const points = new Float32Array(n.points.length + r.points.length);
  for (let i = 0; i < n.points.length; i += 2) {
    points[i] = n.points[i]!;
    points[i + 1] = n.points[i + 1]! + 0.55;
  }
  for (let i = 0; i < r.points.length; i += 2) {
    points[n.points.length + i] = r.points[i]!;
    points[n.points.length + i + 1] = r.points[i + 1]! - 0.75;
  }
  return {
    key: `identity:${name}:${role}`,
    spec: { kind: 'points2d', points, pixel: Math.max(n.pixel, r.pixel), depth: 0.3 },
    offset: [0, 7.3, 0.5],
  };
}

/**
 * Hero shape at each outer station (placeholders until Phases 5–6 give each
 * station its real content). Floats above the station platform.
 */
const STATION_SHAPES: Record<Exclude<StationId, 'core'>, ShapeRequest['spec']> = {
  assembly: { kind: 'cube', size: 4 },
  schematics: { kind: 'icosahedron', radius: 3 },
  archive: { kind: 'torus', radius: 2.6, tube: 0.8 },
  comms: { kind: 'sphere', radius: 2.4 },
};

export function stationHero(id: Exclude<StationId, 'core'>): ShapeRequest {
  const [x, , z] = STATIONS[id].position;
  return { key: `station:${id}`, spec: STATION_SHAPES[id], offset: [x, 4.2, z] };
}
