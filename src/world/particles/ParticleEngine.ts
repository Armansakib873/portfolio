/**
 * Backend-agnostic particle engine API (plan 6.1). The WebGL2 GPGPU backend
 * lives in ./gpgpu; a WebGPU/TSL compute backend can implement the same
 * interface later without touching the scene code.
 */
import type { Texture, Vector3 } from 'three';

export interface SimParams {
  /** 0 = free cloud, 1 = locked to the target shape. */
  assemble: number;
  /** Morph progress from snapshot (A) to new shape (B). */
  morph: number;
  stagger: number;
  spring: number;
  baseDamping: number;
  noise: number;
  maxSpeed: number;
  center: Vector3;
  pointer: Vector3;
  pointerRadius: number;
  pointerStrength: number;
  shockOrigin: Vector3;
  /** Seconds since the last shockwave; negative = none active. */
  shockTime: number;
  shockStrength: number;
}

export interface ParticleEngine {
  /** Simulation texture edge length; particle count = size². */
  readonly size: number;
  readonly count: number;
  readonly positionTexture: Texture;
  readonly velocityTexture: Texture;
  /**
   * Start a morph: the current particle positions become the start shape and
   * `targets` (xyzw per particle) the end shape. Drive `params.morph` 0 → 1.
   */
  setTargets(targets: Float32Array, boundsY: [number, number]): void;
  step(dt: number, time: number, params: SimParams): void;
  dispose(): void;
}
