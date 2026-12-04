/**
 * Per-frame shared state for the Assembly Line: the build controller writes
 * the phase and progress, the arms read them and write their tool-tip
 * positions back (the swarm uses those as particle emitters). Plain mutable
 * object, never React state: it changes every frame.
 */
import { Vector3 } from 'three';

export type BuildPhase = 'idle' | 'disassemble' | 'reach' | 'build' | 'retract';

export const assemblyBus = {
  phase: 'idle' as BuildPhase,
  /** 0 → 1, bottom to top. */
  build: 1,
  /** Center and size of the object being built (world space). */
  center: new Vector3(),
  radius: 2,
  halfHeight: 2,
  emitters: [new Vector3(), new Vector3(), new Vector3()],
  /** Joint speed of each arm (rad/s), drives the servo sound. */
  servo: [0, 0, 0],
  /** Visitor is hovering the finished object. */
  hover: false,
};
