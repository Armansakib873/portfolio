/**
 * Pure shape generators: every shape returns exactly `count` points, Morton
 * sorted and packed as xyzw (w = 1). Runs inside the targets worker, and is
 * plain math so it can be unit tested in Node.
 */
import { mortonSort } from './morton';
import { atom, grid, helix, tube } from './procedural';
import { rng } from './random';

export type ShapeSpec =
  | { kind: 'cloud'; radius: number }
  | { kind: 'sphere'; radius: number }
  | { kind: 'cube'; size: number }
  | { kind: 'torus'; radius: number; tube: number }
  | { kind: 'icosahedron'; radius: number }
  | { kind: 'atom'; radius: number }
  | { kind: 'grid'; size: number }
  | { kind: 'helix'; radius: number; height: number; turns: number }
  /** Tunnel around a polyline given as a flat xyz list. */
  | { kind: 'tube'; path: number[]; radius: number }
  /** 2D point set (x,y pairs in world units), e.g. rasterized text. */
  | { kind: 'points2d'; points: Float32Array; pixel: number; depth: number };

export interface TargetRequest {
  /** Cache key; must change whenever the spec changes. */
  key: string;
  spec: ShapeSpec;
  count: number;
  offset: readonly [number, number, number];
  seed?: number;
}

export interface TargetResult {
  positions: Float32Array;
  boundsY: [number, number];
}

type Rand = () => number;
type Emit = (x: number, y: number, z: number) => void;

function unitVector(r: Rand): [number, number, number] {
  const z = r() * 2 - 1;
  const a = r() * Math.PI * 2;
  const s = Math.sqrt(1 - z * z);
  return [s * Math.cos(a), s * Math.sin(a), z];
}

function cloud(n: number, r: Rand, emit: Emit, radius: number) {
  for (let i = 0; i < n; i++) {
    const [x, y, z] = unitVector(r);
    const d = radius * Math.cbrt(r());
    emit(x * d, y * d, z * d);
  }
}

function sphere(n: number, r: Rand, emit: Emit, radius: number) {
  for (let i = 0; i < n; i++) {
    const [x, y, z] = unitVector(r);
    // 85% on the shell, 15% on an inner shell for depth.
    const d = r() < 0.85 ? radius : radius * 0.55;
    emit(x * d, y * d, z * d);
  }
}

function cube(n: number, r: Rand, emit: Emit, size: number) {
  const h = size / 2;
  for (let i = 0; i < n; i++) {
    const p = [r() * size - h, r() * size - h, r() * size - h];
    if (r() < 0.3) {
      // Edge: pin two axes to ±h.
      const free = Math.floor(r() * 3);
      for (let a = 0; a < 3; a++) if (a !== free) p[a] = r() < 0.5 ? -h : h;
    } else {
      // Face: pin one axis to ±h.
      p[Math.floor(r() * 3)] = r() < 0.5 ? -h : h;
    }
    emit(p[0]!, p[1]!, p[2]!);
  }
}

function torus(n: number, r: Rand, emit: Emit, R: number, tube: number) {
  let i = 0;
  while (i < n) {
    const u = r() * Math.PI * 2;
    const v = r() * Math.PI * 2;
    // Rejection sampling: the outer side of a torus has more area than the inner.
    if (r() > (R + tube * Math.cos(v)) / (R + tube)) continue;
    const ring = R + tube * Math.cos(v);
    emit(ring * Math.cos(u), tube * Math.sin(v), ring * Math.sin(u));
    i++;
  }
}

const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_V = [
  [-1, PHI, 0],
  [1, PHI, 0],
  [-1, -PHI, 0],
  [1, -PHI, 0],
  [0, -1, PHI],
  [0, 1, PHI],
  [0, -1, -PHI],
  [0, 1, -PHI],
  [PHI, 0, -1],
  [PHI, 0, 1],
  [-PHI, 0, -1],
  [-PHI, 0, 1],
] as const;
const ICO_F = [
  [0, 11, 5],
  [0, 5, 1],
  [0, 1, 7],
  [0, 7, 10],
  [0, 10, 11],
  [1, 5, 9],
  [5, 11, 4],
  [11, 10, 2],
  [10, 7, 6],
  [7, 1, 8],
  [3, 9, 4],
  [3, 4, 2],
  [3, 2, 6],
  [3, 6, 8],
  [3, 8, 9],
  [4, 9, 5],
  [2, 4, 11],
  [6, 2, 10],
  [8, 6, 7],
  [9, 8, 1],
] as const;

function icosahedron(n: number, r: Rand, emit: Emit, radius: number) {
  const s = radius / Math.hypot(1, PHI);
  const v = (i: number) => ICO_V[i]!.map((c) => c * s) as [number, number, number];
  for (let i = 0; i < n; i++) {
    const f = ICO_F[Math.floor(r() * ICO_F.length)]!;
    const a = v(f[0]),
      b = v(f[1]),
      c = v(f[2]);
    let u = r(),
      w = r();
    if (r() < 0.35) {
      // Edge a→b: crisp wireframe look.
      w = 0;
    } else if (u + w > 1) {
      // Fold back into the triangle for uniform area sampling.
      u = 1 - u;
      w = 1 - w;
    }
    emit(
      a[0] + (b[0] - a[0]) * u + (c[0] - a[0]) * w,
      a[1] + (b[1] - a[1]) * u + (c[1] - a[1]) * w,
      a[2] + (b[2] - a[2]) * u + (c[2] - a[2]) * w,
    );
  }
}

function points2d(n: number, r: Rand, emit: Emit, pts: Float32Array, pixel: number, depth: number) {
  const m = pts.length / 2;
  if (m === 0) return cloud(n, r, emit, 1);
  for (let i = 0; i < n; i++) {
    const j = Math.floor(r() * m) * 2;
    emit(pts[j]! + (r() - 0.5) * pixel, pts[j + 1]! + (r() - 0.5) * pixel, (r() - 0.5) * depth);
  }
}

export function generate(req: TargetRequest): TargetResult {
  const { spec, count, offset } = req;
  const r = rng(req.seed ?? 1337);
  const xyz = new Float32Array(count * 3);
  let k = 0;
  const emit: Emit = (x, y, z) => {
    xyz[k++] = x;
    xyz[k++] = y;
    xyz[k++] = z;
  };
  switch (spec.kind) {
    case 'cloud':
      cloud(count, r, emit, spec.radius);
      break;
    case 'sphere':
      sphere(count, r, emit, spec.radius);
      break;
    case 'cube':
      cube(count, r, emit, spec.size);
      break;
    case 'torus':
      torus(count, r, emit, spec.radius, spec.tube);
      break;
    case 'icosahedron':
      icosahedron(count, r, emit, spec.radius);
      break;
    case 'atom':
      atom(count, r, emit, spec.radius);
      break;
    case 'grid':
      grid(count, r, emit, spec.size);
      break;
    case 'helix':
      helix(count, r, emit, spec.radius, spec.height, spec.turns);
      break;
    case 'tube':
      tube(count, r, emit, spec.path, spec.radius);
      break;
    case 'points2d':
      points2d(count, r, emit, spec.points, spec.pixel, spec.depth);
      break;
  }

  const sorted = mortonSort(xyz);
  const positions = new Float32Array(count * 4);
  let minY = Infinity,
    maxY = -Infinity;
  for (let i = 0; i < count; i++) {
    const y = sorted[i * 3 + 1]! + offset[1];
    positions[i * 4] = sorted[i * 3]! + offset[0];
    positions[i * 4 + 1] = y;
    positions[i * 4 + 2] = sorted[i * 3 + 2]! + offset[2];
    positions[i * 4 + 3] = 1;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  return { positions, boundsY: [minY, maxY] };
}
