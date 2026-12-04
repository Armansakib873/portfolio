/**
 * Splits the single particle pool into contiguous slices ("groups"). Each
 * group has its own target shape, morph and assemble state, so the core ring,
 * the hero object and ambient dust can all move independently in one draw call.
 */

export const GROUP_IDS = ['core', 'hero', 'ambient'] as const;
export type GroupId = (typeof GROUP_IDS)[number];
/** Must match MAX_GROUPS in velocity.frag.glsl. */
export const MAX_GROUPS = 4;

export const GROUP_FRACTIONS: Record<GroupId, number> = {
  core: 0.12,
  hero: 0.76,
  // Kept small: background dust should be atmosphere, not clutter.
  ambient: 0.12,
};

export interface Slice {
  id: GroupId;
  index: number;
  start: number;
  count: number;
}

export function allocate(total: number, fractions = GROUP_FRACTIONS): Slice[] {
  let start = 0;
  return GROUP_IDS.map((id, index) => {
    const last = index === GROUP_IDS.length - 1;
    // The last group takes the remainder so slices always cover the pool exactly.
    const count = last ? total - start : Math.floor(total * fractions[id]);
    const slice = { id, index, start, count };
    start += count;
    return slice;
  });
}
