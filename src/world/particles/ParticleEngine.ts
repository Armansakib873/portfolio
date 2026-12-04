/**
 * Backend-agnostic particle engine API (plan 6.1). The WebGL2 GPGPU backend
 * lives in ./gpgpu; a WebGPU/TSL compute backend can implement the same
 * interface later without touching the scene code.
 */
import type { Texture, Vector3 } from 'three';

/** Per-group state; one entry per slice of the pool. */
export interface GroupParams {
  /** 0 = free cloud, 1 = locked to the target shape. */
  assemble: number;
  /** Morph progress from the snapshot (A) to the group's new shape (B). */
  morph: number;
  /** Target rotation speed around the group center's Y axis (rad/s). */
  spin: number;
  /** Extra static rotation of the target around the group center's Y axis (rad). */
  angle: number;
  center: Vector3;
  boundsY: [number, number];
  /**
   * Build progress 0 → 1 (bottom to top). Particles above it wait in the
   * reservoir (morph snapshot), the band just above it gathers at the nearest
   * arm-tip emitter, and everything below has flown to its final target.
   * 1 = no build gating.
   */
  build: number;
}

export interface SimParams {
  groups: GroupParams[];
  /** Arm-tip positions that feed the build (always 3). */
  emitters: Vector3[];
  /** Scroll pull offset for the hero group (world units). */
  pull: Vector3;
  stagger: number;
  spring: number;
  baseDamping: number;
  noise: number;
  maxSpeed: number;
  pointer: Vector3;
  pointerRadius: number;
  pointerStrength: number;
  shockOrigin: Vector3;
  /** Seconds since the last shockwave; negative = none active. */
  shockTime: number;
  shockStrength: number;
  shockSpeed: number;
  shockDecay: number;
  shockWidth: number;
}

export interface ParticleEngine {
  /** Simulation texture edge length; particle count = size². */
  readonly size: number;
  readonly count: number;
  readonly positionTexture: Texture;
  readonly velocityTexture: Texture;
  /**
   * Give particles [start, start + data.length/4) a new target shape. Their
   * current positions become the morph start; drive the group's `morph` 0 → 1.
   */
  setTargets(start: number, data: Float32Array): void;
  step(dt: number, time: number, params: SimParams): void;
  dispose(): void;
}
