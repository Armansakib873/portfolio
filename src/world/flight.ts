/**
 * Mutable per-frame state shared by the camera rig, the swarm and effects
 * that react to flights. Plain objects, not React state: they change every
 * frame and must not trigger re-renders.
 */
import { Vector3 } from 'three';

export const flight = {
  /** 0 at rest, peaks at 1 mid-flight. */
  warp: 0,
  /**
   * Scroll pull: world-space offset the hero particles lean toward the next
   * station while the visitor scrolls (set by the swarm each frame).
   */
  pull: new Vector3(),
};

/** Scroll accumulated toward the next (+) or previous (−) station. */
export const wheel = {
  /**
   * Scroll distance (wheel deltaY units) that launches the journey: about two
   * mouse-wheel clicks (~120 each) or a short trackpad swipe.
   */
  THRESHOLD: 200,
  /** The pull holds this long after the last scroll before easing back (ms). */
  HOLD_MS: 600,
  acc: 0,
  last: 0,
};

/** Last user input time (ms, performance.now) for idle detection. */
export const input = {
  last: typeof performance === 'undefined' ? 0 : performance.now(),
  mark(): void {
    input.last = performance.now();
  },
};
