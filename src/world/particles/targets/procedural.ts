/**
 * Procedural point shapes for the stations: atom (skills), lattice grid
 * (skills) and a double helix (timeline). Plain math, used by the worker.
 */
type Rand = () => number;
type Emit = (x: number, y: number, z: number) => void;

/** Rotate (x, y, z) around X by ax, then around Y by ay. */
function rotXY(x: number, y: number, z: number, ax: number, ay: number): [number, number, number] {
  const y1 = y * Math.cos(ax) - z * Math.sin(ax);
  const z1 = y * Math.sin(ax) + z * Math.cos(ax);
  return [x * Math.cos(ay) + z1 * Math.sin(ay), y1, -x * Math.sin(ay) + z1 * Math.cos(ay)];
}

/** Nucleus plus three tilted electron orbits (a generic atom diagram). */
export function atom(n: number, r: Rand, emit: Emit, radius: number): void {
  for (let i = 0; i < n; i++) {
    if (r() < 0.22) {
      // Nucleus: a dense little ball.
      const z = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const s = Math.sqrt(1 - z * z);
      const d = radius * 0.22 * Math.cbrt(r());
      emit(s * Math.cos(a) * d, z * d, s * Math.sin(a) * d);
      continue;
    }
    const ring = Math.floor(r() * 3);
    const t = r() * Math.PI * 2;
    const jitter = (r() - 0.5) * radius * 0.04;
    const x = Math.cos(t) * (radius + jitter);
    const z = Math.sin(t) * (radius + jitter);
    emit(...rotXY(x, 0, z, 1.2, (ring * Math.PI) / 3));
  }
}

/** Crystal-lattice grid: glowing nodes joined by straight edges. */
export function grid(n: number, r: Rand, emit: Emit, size: number, cells = 4): void {
  const step = size / cells;
  const h = size / 2;
  const node = () => Math.floor(r() * (cells + 1)) * step - h;
  for (let i = 0; i < n; i++) {
    const p = [node(), node(), node()];
    if (r() < 0.35) {
      // Node blob.
      for (let a = 0; a < 3; a++) p[a]! += (r() - 0.5) * step * 0.12;
    } else {
      // Edge: slide along one axis toward the next node.
      const axis = Math.floor(r() * 3);
      p[axis] = Math.min(h, p[axis]! + r() * step);
    }
    emit(p[0]!, p[1]!, p[2]!);
  }
}

/** Double helix around the Y axis with rungs, centered vertically. */
export function helix(
  n: number,
  r: Rand,
  emit: Emit,
  radius: number,
  height: number,
  turns: number,
): void {
  const rungs = 16;
  for (let i = 0; i < n; i++) {
    if (r() < 0.2) {
      // Rung: straight line between the strands at a fixed height.
      const k = Math.floor(r() * rungs) + 0.5;
      const t = k / rungs;
      const a = t * turns * Math.PI * 2;
      const u = r() * 2 - 1;
      emit(Math.cos(a) * radius * u, (t - 0.5) * height, Math.sin(a) * radius * u);
      continue;
    }
    const t = r();
    const a = t * turns * Math.PI * 2 + (r() < 0.5 ? 0 : Math.PI);
    const j = radius * 0.05;
    emit(
      Math.cos(a) * radius + (r() - 0.5) * j,
      (t - 0.5) * height + (r() - 0.5) * j,
      Math.sin(a) * radius + (r() - 0.5) * j,
    );
  }
}

/** Angle (radians, before group rotation) of a helix strand at height fraction t. */
export function helixAngle(t: number, turns: number): number {
  return t * turns * Math.PI * 2;
}

/**
 * Tube of particles around a polyline (flat xyz list): the tunnel the swarm
 * forms along the camera's flight path, so the visitor flies through it.
 */
export function tube(n: number, r: Rand, emit: Emit, path: number[], radius: number): void {
  const pts: [number, number, number][] = [];
  for (let i = 0; i + 2 < path.length; i += 3) pts.push([path[i]!, path[i + 1]!, path[i + 2]!]);
  if (pts.length < 2) return;
  // Cumulative segment lengths, to sample evenly along the path.
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    cum.push(cum[i - 1]! + Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  }
  const total = cum[cum.length - 1]! || 1;
  for (let k = 0; k < n; k++) {
    const d = r() * total;
    let i = 1;
    while (i < cum.length - 1 && cum[i]! < d) i++;
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const seg = cum[i]! - cum[i - 1]! || 1;
    const u = (d - cum[i - 1]!) / seg;
    // Tangent and a perpendicular frame (N, B) around it.
    let tx = b[0] - a[0],
      ty = b[1] - a[1],
      tz = b[2] - a[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    // N = T × up (fall back to X if T is vertical), B = T × N.
    let nx = -tz,
      ny = 0,
      nz = tx;
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-4) {
      nx = 1;
      ny = 0;
      nz = 0;
    } else {
      nx /= nl;
      nz /= nl;
    }
    const bx = ty * nz - tz * ny,
      by = tz * nx - tx * nz,
      bz = tx * ny - ty * nx;
    const ang = r() * Math.PI * 2;
    const rad = radius * (0.75 + r() * 0.5);
    const c = Math.cos(ang) * rad;
    const s = Math.sin(ang) * rad;
    emit(
      a[0] + (b[0] - a[0]) * u + nx * c + bx * s,
      a[1] + (b[1] - a[1]) * u + ny * c + by * s,
      a[2] + (b[2] - a[2]) * u + nz * c + bz * s,
    );
  }
}
