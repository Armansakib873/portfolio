/**
 * Owns the single world swarm: engine, points mesh, particle groups, pointer
 * field and shockwaves. Plain class so React only mounts/unmounts it.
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
import { allocate, GROUP_IDS, type GroupId, type Slice } from './allocator';
import { GpgpuEngine } from './gpgpu/GpgpuEngine';
import type { GroupParams, SimParams } from './ParticleEngine';
import { createSwarmMaterial, type SwarmMaterial } from './SwarmMaterial';
import { requestTargets } from './targets/client';
import type { TargetRequest } from './targets/shapes';

export type ShapeRequest = Omit<TargetRequest, 'count'>;
export type GroupShapes = Record<GroupId, ShapeRequest>;

export interface ShockOptions {
  origin?: Vector3;
  strength?: number;
  speed?: number;
  decay?: number;
  width?: number;
}

interface Group extends GroupParams {
  slice: Slice;
  shape: ShapeRequest;
}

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

/** Fetch every group's targets for a pool of size² particles. */
async function buildPool(size: number, shapes: GroupShapes) {
  const slices = allocate(size * size);
  const results = await Promise.all(
    slices.map((s) => requestTargets({ ...shapes[s.id], count: s.count })),
  );
  const data = new Float32Array(size * size * 4);
  slices.forEach((s, i) => data.set(results[i]!.positions, s.start * 4));
  return { slices, data, bounds: results.map((r) => r.boundsY) };
}

export class SwarmRuntime {
  readonly points: Points<BufferGeometry, SwarmMaterial>;
  private engine: GpgpuEngine;
  private readonly groups: Record<GroupId, Group>;
  private readonly pointerNdc = new Vector2();
  private pointerActive = false;
  private shockClock = -1;
  private disposed = false;
  readonly params: SimParams;

  private constructor(
    private readonly gl: WebGLRenderer,
    private readonly type: TextureDataType,
    size: number,
    pool: Awaited<ReturnType<typeof buildPool>>,
    shapes: GroupShapes,
  ) {
    this.engine = new GpgpuEngine(gl, size, pool.data, pool.slices, type);
    const groups = {} as Record<GroupId, Group>;
    pool.slices.forEach((slice, i) => {
      groups[slice.id] = {
        slice,
        shape: shapes[slice.id],
        assemble: 0,
        morph: 1,
        spin: 0,
        center: new Vector3(...shapes[slice.id].offset),
        boundsY: pool.bounds[i]!,
        build: 1,
        angle: 0,
      };
    });
    this.groups = groups;
    this.params = {
      groups: GROUP_IDS.map((id) => groups[id]),
      emitters: [FAR.clone(), FAR.clone(), FAR.clone()],
      pull: new Vector3(),
      stagger: 0.8,
      spring: 9,
      baseDamping: 0.9,
      noise: 5,
      maxSpeed: 25,
      pointer: FAR.clone(),
      pointerRadius: 2.2,
      pointerStrength: 90,
      shockOrigin: new Vector3(),
      shockTime: -1,
      shockStrength: 45,
      shockSpeed: 14,
      shockDecay: 2.5,
      shockWidth: 0.9,
    };
    this.points = new Points(buildGeometry(size), createSwarmMaterial(this.params.pointer));
    this.points.frustumCulled = false; // positions live on the GPU; bounds are unknown
  }

  static async create(gl: WebGLRenderer, type: TextureDataType, size: number, shapes: GroupShapes) {
    return new SwarmRuntime(gl, type, size, await buildPool(size, shapes), shapes);
  }

  get count(): number {
    return this.engine.count;
  }

  /** Morph one group to a new shape. Safe mid-morph: starts from where particles are. */
  async morphGroup(id: GroupId, shape: ShapeRequest, duration = 2.2): Promise<void> {
    const g = this.groups[id];
    g.shape = shape;
    const engine = this.engine;
    const t = await requestTargets({ ...shape, count: g.slice.count });
    // Bail if the pool was resized or another morph replaced this one meanwhile.
    if (this.disposed || this.engine !== engine || g.shape !== shape) return;
    this.engine.setTargets(g.slice.start, t.positions);
    g.boundsY = t.boundsY;
    g.center.set(...shape.offset);
    gsap.killTweensOf(g, 'morph');
    g.morph = 0;
    gsap.to(g, { morph: 1, duration, ease: 'power2.inOut' });
  }

  assembleGroup(id: GroupId, to: number, duration = 2): void {
    const g = this.groups[id];
    gsap.killTweensOf(g, 'assemble');
    gsap.to(g, { assemble: to, duration, ease: 'power2.inOut' });
  }

  setSpin(id: GroupId, spin: number): void {
    this.groups[id].spin = spin;
  }

  /** Static rotation of a group's target shape around its center's Y axis. */
  setAngle(id: GroupId, angle: number): void {
    this.groups[id].angle = angle;
  }

  /** Build gate for a group (see GroupParams.build). */
  setBuild(id: GroupId, build: number): void {
    this.groups[id].build = build;
  }

  /** Hero-group lean toward the next station while scrolling. */
  setPull(v: Vector3): void {
    this.params.pull.copy(v);
  }

  /** Where the hero group currently is (its shape's center). */
  get heroCenter(): Vector3 {
    return this.groups.hero.center;
  }

  /** Arm-tip emitter positions (copied every frame by the assembly line). */
  setEmitters(points: readonly Vector3[]): void {
    points.forEach((p, i) => this.params.emitters[i]?.copy(p));
  }

  /** Change particle count live (quality tier change). */
  async resize(size: number): Promise<void> {
    if (size === this.engine.size) return;
    const shapes = Object.fromEntries(
      GROUP_IDS.map((id) => [id, this.groups[id].shape]),
    ) as GroupShapes;
    const pool = await buildPool(size, shapes);
    if (this.disposed) return;
    // Start new particles slightly scattered around their shapes, then settle.
    const init = Float32Array.from(pool.data);
    for (let i = 0; i < init.length; i += 4) {
      init[i]! += (Math.random() - 0.5) * 0.6;
      init[i + 1]! += (Math.random() - 0.5) * 0.6;
      init[i + 2]! += (Math.random() - 0.5) * 0.6;
    }
    const next = new GpgpuEngine(this.gl, size, init, pool.slices, this.type);
    next.setTargets(0, pool.data);
    this.engine.dispose();
    this.engine = next;
    pool.slices.forEach((slice, i) => {
      const g = this.groups[slice.id];
      g.slice = slice;
      g.boundsY = pool.bounds[i]!;
      gsap.killTweensOf(g, 'morph');
      g.morph = 1;
    });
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

  /** Shockwave from `origin` (default: the pointer, else the hero center). */
  shock(o: ShockOptions = {}): void {
    const p = this.params;
    p.shockOrigin.copy(o.origin ?? (this.pointerActive ? p.pointer : this.groups.hero.center));
    p.shockStrength = o.strength ?? 45;
    p.shockSpeed = o.speed ?? 14;
    p.shockDecay = o.decay ?? 2.5;
    p.shockWidth = o.width ?? 0.9;
    this.shockClock = 0;
  }

  update(dt: number, time: number, camera: Camera, viewportHeight: number, tuning: Tuning): void {
    const p = this.params;
    p.spring = tuning.spring;
    p.noise = tuning.noise;
    p.pointerRadius = tuning.pointerRadius;
    p.pointerStrength = tuning.pointerStrength;

    // Pointer: intersect the mouse ray with a plane through the hero center
    // that faces the camera, giving a world-space point for the force field.
    if (this.pointerActive) {
      camera.getWorldDirection(camDir);
      plane.setFromNormalAndCoplanarPoint(camDir.negate(), this.groups.hero.center);
      ray.setFromCamera(this.pointerNdc, camera);
      p.pointer.copy(ray.ray.intersectPlane(plane, hit) ?? FAR);
    } else {
      p.pointer.copy(FAR);
    }

    if (this.shockClock >= 0) {
      this.shockClock += dt;
      if (this.shockClock > 5) this.shockClock = -1;
    }
    p.shockTime = this.shockClock;

    this.engine.step(dt, time, p);

    const u = this.points.material.uniforms;
    u.tPos.value = this.engine.positionTexture;
    u.tVel.value = this.engine.velocityTexture;
    u.uViewportHeight.value = viewportHeight;
    u.uFocus.value = camera.position.distanceTo(this.groups.hero.center);
    u.uSize.value = tuning.particleSize;
    u.uIntensity.value = tuning.particleIntensity;
    u.uDof.value = tuning.dof;
    u.uPointerRadius.value = tuning.pointerRadius;
  }

  dispose(): void {
    this.disposed = true;
    for (const id of GROUP_IDS) gsap.killTweensOf(this.groups[id]);
    this.engine.dispose();
    this.points.geometry.dispose();
    this.points.material.dispose();
  }
}
