/**
 * Owns the single world swarm: engine, points mesh, pointer field, shockwave
 * and morph timing. Plain class so React only mounts/unmounts it.
 */
import gsap from 'gsap';
import {
  BufferAttribute,
  BufferGeometry,
  Plane,
  Points,
  Raycaster,
  Vector2,
  Vector3,
  type Camera,
  type TextureDataType,
  type WebGLRenderer,
} from 'three';
import type { Tuning } from '../tuning';
import { GpgpuEngine } from './gpgpu/GpgpuEngine';
import type { SimParams } from './ParticleEngine';
import { createSwarmMaterial, type SwarmMaterial } from './SwarmMaterial';
import { requestTargets } from './targets/client';
import type { TargetRequest } from './targets/shapes';

export type ShapeRequest = Omit<TargetRequest, 'count'>;

const FAR = new Vector3(0, -1e4, 0);
const ray = new Raycaster();
const plane = new Plane();
const camDir = new Vector3();
const hit = new Vector3();

function buildGeometry(size: number): BufferGeometry {
  const count = size * size;
  const ref = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    // Texel centers, row-major: matches the DataTexture layout.
    ref[i * 2] = ((i % size) + 0.5) / size;
    ref[i * 2 + 1] = (Math.floor(i / size) + 0.5) / size;
  }
  const g = new BufferGeometry();
  // three needs a position attribute for the draw count; the shader ignores it.
  g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('ref', new BufferAttribute(ref, 2));
  return g;
}

export class SwarmRuntime {
  readonly points: Points<BufferGeometry, SwarmMaterial>;
  private engine: GpgpuEngine;
  private shape: ShapeRequest;
  private readonly pointerNdc = new Vector2();
  private pointerActive = false;
  private shockClock = -1;
  private disposed = false;
  readonly params: SimParams = {
    assemble: 0,
    morph: 1,
    stagger: 0.8,
    spring: 9,
    baseDamping: 0.9,
    noise: 5,
    maxSpeed: 25,
    center: new Vector3(),
    pointer: FAR.clone(),
    pointerRadius: 2.2,
    pointerStrength: 90,
    shockOrigin: new Vector3(),
    shockTime: -1,
    shockStrength: 45,
  };

  private constructor(
    private readonly gl: WebGLRenderer,
    private readonly type: TextureDataType,
    size: number,
    init: Float32Array,
    shape: ShapeRequest,
  ) {
    this.shape = shape;
    this.engine = new GpgpuEngine(gl, size, init, type);
    this.points = new Points(buildGeometry(size), createSwarmMaterial(this.params.pointer));
    this.points.frustumCulled = false; // positions live on the GPU; bounds are unknown
    this.params.center.set(...shape.offset);
  }

  static async create(gl: WebGLRenderer, type: TextureDataType, size: number, shape: ShapeRequest) {
    const t = await requestTargets({ ...shape, count: size * size });
    return new SwarmRuntime(gl, type, size, t.positions, shape);
  }

  get count(): number {
    return this.engine.count;
  }

  /** Morph to a new shape. Safe to call mid-morph: starts from where particles are. */
  async morphTo(shape: ShapeRequest, duration = 2.2): Promise<void> {
    this.shape = shape;
    const size = this.engine.size;
    const t = await requestTargets({ ...shape, count: size * size });
    if (this.disposed || this.engine.size !== size || this.shape !== shape) return;
    this.engine.setTargets(t.positions, t.boundsY);
    this.params.center.set(...shape.offset);
    gsap.killTweensOf(this.params, 'morph');
    this.params.morph = 0;
    gsap.to(this.params, { morph: 1, duration, ease: 'power2.inOut' });
  }

  assemble(to: number, duration = 2): void {
    gsap.killTweensOf(this.params, 'assemble');
    gsap.to(this.params, { assemble: to, duration, ease: 'power2.inOut' });
  }

  /** Change particle count live (quality tier change). */
  async resize(size: number): Promise<void> {
    if (size === this.engine.size) return;
    const t = await requestTargets({ ...this.shape, count: size * size });
    if (this.disposed) return;
    // Start the new particles slightly scattered around the shape, then settle.
    const init = Float32Array.from(t.positions);
    for (let i = 0; i < init.length; i += 4) {
      init[i]! += (Math.random() - 0.5) * 0.6;
      init[i + 1]! += (Math.random() - 0.5) * 0.6;
      init[i + 2]! += (Math.random() - 0.5) * 0.6;
    }
    this.engine.dispose();
    this.engine = new GpgpuEngine(this.gl, size, init, this.type);
    this.engine.setTargets(t.positions, t.boundsY);
    this.params.morph = 1;
    this.points.geometry.dispose();
    this.points.geometry = buildGeometry(size);
  }

  setPointer(ndcX: number, ndcY: number): void {
    this.pointerNdc.set(ndcX, ndcY);
    this.pointerActive = true;
  }

  clearPointer(): void {
    this.pointerActive = false;
  }

  /** Shockwave from the current pointer position (or the swarm center). */
  shock(): void {
    this.params.shockOrigin.copy(this.pointerActive ? this.params.pointer : this.params.center);
    this.shockClock = 0;
  }

  update(dt: number, time: number, camera: Camera, viewportHeight: number, tuning: Tuning): void {
    const p = this.params;
    p.spring = tuning.spring;
    p.noise = tuning.noise;
    p.pointerRadius = tuning.pointerRadius;
    p.pointerStrength = tuning.pointerStrength;
    p.shockStrength = tuning.shockStrength;

    // Pointer: intersect the mouse ray with a plane through the swarm center
    // that faces the camera, giving a world-space point for the force field.
    if (this.pointerActive) {
      camera.getWorldDirection(camDir);
      plane.setFromNormalAndCoplanarPoint(camDir.negate(), p.center);
      ray.setFromCamera(this.pointerNdc, camera);
      p.pointer.copy(ray.ray.intersectPlane(plane, hit) ?? FAR);
    } else {
      p.pointer.copy(FAR);
    }

    if (this.shockClock >= 0) {
      this.shockClock += dt;
      if (this.shockClock > 3) this.shockClock = -1;
    }
    p.shockTime = this.shockClock;

    this.engine.step(dt, time, p);

    const u = this.points.material.uniforms;
    u.tPos.value = this.engine.positionTexture;
    u.tVel.value = this.engine.velocityTexture;
    u.uViewportHeight.value = viewportHeight;
    u.uFocus.value = camera.position.distanceTo(p.center);
    u.uSize.value = tuning.particleSize;
    u.uIntensity.value = tuning.particleIntensity;
    u.uDof.value = tuning.dof;
    u.uPointerRadius.value = tuning.pointerRadius;
  }

  dispose(): void {
    this.disposed = true;
    gsap.killTweensOf(this.params);
    this.engine.dispose();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
