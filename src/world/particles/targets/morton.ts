/**
 * Morton (Z-order) sorting. Points close together in 3D get close codes, so
 * after sorting both the old and the new shape, particle i travels to a
 * spatially similar spot. Without this, random pairing makes every particle
 * cross through the middle during a morph.
 */

/** Spread the lower 10 bits of v so there are two zero bits between each. */
function expandBits(v: number): number {
  v = (v * 0x00010001) & 0xff0000ff;
  v = (v * 0x00000101) & 0x0f00f00f;
  v = (v * 0x00000011) & 0xc30c30c3;
  v = (v * 0x00000005) & 0x49249249;
  return v >>> 0;
}

export function mortonCode(x: number, y: number, z: number): number {
  return ((expandBits(x) << 2) | (expandBits(y) << 1) | expandBits(z)) >>> 0;
}

/** Returns a new xyz array sorted along the Z-order curve of its bounding box. */
export function mortonSort(xyz: Float32Array): Float32Array {
  const n = xyz.length / 3;
  let minX = Infinity,
    minY = Infinity,
    minZ = Infinity;
  let maxX = -Infinity,
    maxY = -Infinity,
    maxZ = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = xyz[i * 3]!,
      y = xyz[i * 3 + 1]!,
      z = xyz[i * 3 + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  // One shared scale keeps proportions, so a flat shape still sorts sensibly.
  const span = Math.max(maxX - minX, maxY - minY, maxZ - minZ, 1e-6);
  const q = (v: number, min: number) => Math.min(1023, Math.floor(((v - min) / span) * 1023));

  const codes = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    codes[i] = mortonCode(q(xyz[i * 3]!, minX), q(xyz[i * 3 + 1]!, minY), q(xyz[i * 3 + 2]!, minZ));
  }
  const order = new Uint32Array(n);
  for (let i = 0; i < n; i++) order[i] = i;
  order.sort((a, b) => codes[a]! - codes[b]!);

  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const s = order[i]! * 3;
    out[i * 3] = xyz[s]!;
    out[i * 3 + 1] = xyz[s + 1]!;
    out[i * 3 + 2] = xyz[s + 2]!;
  }
  return out;
}
