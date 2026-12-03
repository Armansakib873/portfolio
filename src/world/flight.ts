/**
 * Mutable per-frame state shared by the camera rig and effects that react to
 * flights (warp streaks, chromatic aberration). Plain object, not React state:
 * it changes every frame and must not trigger re-renders.
 */
export const flight = {
  /** 0 at rest, peaks at 1 mid-flight. */
  warp: 0,
};

/** Last user input time (ms, performance.now) for idle detection. */
export const input = {
  last: typeof performance === 'undefined' ? 0 : performance.now(),
  mark(): void {
    input.last = performance.now();
  },
};
