/**
 * WebGL2 GPGPU particle engine: ping-pong float render targets for velocity
 * and position, a start-shape snapshot (A), an end-shape texture (B) and a
 * static texture holding each particle's group index.
 */
import {
  DataTexture,
  FloatType,
  NearestFilter,
  RGBAFormat,
  ShaderMaterial,
  Vector2,
  Vector3,
  WebGLRenderTarget,
  type TextureDataType,
  type WebGLRenderer,
} from 'three';
import { MAX_GROUPS, type Slice } from '../allocator';
import type { ParticleEngine, SimParams } from '../ParticleEngine';
import copyFrag from '../shaders/copy.frag.glsl';
import positionFrag from '../shaders/position.frag.glsl';
import quadVert from '../shaders/quad.vert.glsl';
import velocityFrag from '../shaders/velocity.frag.glsl';
import { FullscreenPass } from './FullscreenPass';

type Pair = [WebGLRenderTarget, WebGLRenderTarget];

function dataTexture(data: Float32Array, size: number): DataTexture {
  const tex = new DataTexture(data, size, size, RGBAFormat, FloatType);
  tex.minFilter = tex.magFilter = NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

function material(fragmentShader: string, uniforms: Record<string, { value: unknown }>) {
  return new ShaderMaterial({
    vertexShader: quadVert,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
}

const fill = <T>(make: () => T): T[] => Array.from({ length: MAX_GROUPS }, make);

export class GpgpuEngine implements ParticleEngine {
  readonly count: number;
  private readonly pass = new FullscreenPass();
  private readonly pos: Pair;
  private readonly vel: Pair;
  private readonly targetA: WebGLRenderTarget;
  private readonly targetB: DataTexture;
  private readonly targetData: Float32Array;
  private readonly groupTex: DataTexture;
  private readonly velMat: ShaderMaterial;
  private readonly posMat: ShaderMaterial;
  private readonly copyMat: ShaderMaterial;
  // Uniform arrays (fixed length MAX_GROUPS), updated in place every step.
  private readonly uMorph = fill(() => 1);
  private readonly uAssemble = fill(() => 0);
  private readonly uSpin = fill(() => 0);
  private readonly uAngle = fill(() => 0);
  private readonly uBuild = fill(() => 1);
  private readonly uEmitters = [new Vector3(), new Vector3(), new Vector3()];
  private readonly uBoundsY = fill(() => new Vector2(0, 1));
  private readonly uCenter = fill(() => new Vector3());

  /**
   * @param init xyzw per particle (size² × 4). w is replaced with a random seed.
   * @param type FloatType when EXT_color_buffer_float exists, else HalfFloatType.
   */
  constructor(
    private readonly gl: WebGLRenderer,
    readonly size: number,
    init: Float32Array,
    slices: Slice[],
    type: TextureDataType,
  ) {
    this.count = size * size;
    const rt = () =>
      new WebGLRenderTarget(size, size, {
        type,
        format: RGBAFormat,
        minFilter: NearestFilter,
        magFilter: NearestFilter,
        depthBuffer: false,
        stencilBuffer: false,
        generateMipmaps: false,
      });
    this.pos = [rt(), rt()];
    this.vel = [rt(), rt()];
    this.targetA = rt();

    this.targetData = Float32Array.from(init);
    for (let i = 3; i < this.targetData.length; i += 4) this.targetData[i] = Math.random();
    this.targetB = dataTexture(this.targetData, size);

    const groups = new Float32Array(this.count * 4);
    for (const s of slices) {
      for (let i = s.start; i < s.start + s.count; i++) groups[i * 4] = s.index;
    }
    this.groupTex = dataTexture(groups, size);

    this.copyMat = material(copyFrag, { tSource: { value: null } });
    this.velMat = material(velocityFrag, {
      tPos: { value: null },
      tVel: { value: null },
      tTargetA: { value: this.targetA.texture },
      tTargetB: { value: this.targetB },
      tGroup: { value: this.groupTex },
      uMorph: { value: this.uMorph },
      uAssemble: { value: this.uAssemble },
      uSpin: { value: this.uSpin },
      uAngle: { value: this.uAngle },
      uBuild: { value: this.uBuild },
      uEmitters: { value: this.uEmitters },
      uPull: { value: null },
      uBoundsY: { value: this.uBoundsY },
      uGroupCenter: { value: this.uCenter },
      uStagger: { value: 0.8 },
      uSpring: { value: 9 },
      uBaseDamping: { value: 0.9 },
      uNoise: { value: 5 },
      uTime: { value: 0 },
      uDt: { value: 0 },
      uPointer: { value: null },
      uPointerRadius: { value: 2 },
      uPointerStrength: { value: 90 },
      uShockOrigin: { value: null },
      uShockTime: { value: -1 },
      uShockStrength: { value: 45 },
      uShockSpeed: { value: 14 },
      uShockDecay: { value: 2.5 },
      uShockWidth: { value: 0.9 },
      uMaxSpeed: { value: 25 },
    });
    this.posMat = material(positionFrag, {
      tPos: { value: null },
      tVel: { value: null },
      uDt: { value: 0 },
    });

    // Seed both position buffers and the start shape from the init data.
    this.copy(this.targetB, this.pos[0]);
    this.copy(this.targetB, this.pos[1]);
    this.copy(this.targetB, this.targetA);
    this.pass.clear(gl, this.vel[0]);
    this.pass.clear(gl, this.vel[1]);
  }

  get positionTexture() {
    return this.pos[0].texture;
  }

  get velocityTexture() {
    return this.vel[0].texture;
  }

  private copy(source: DataTexture | WebGLRenderTarget, target: WebGLRenderTarget) {
    this.copyMat.uniforms.tSource!.value =
      source instanceof WebGLRenderTarget ? source.texture : source;
    this.pass.render(this.gl, this.copyMat, target);
  }

  setTargets(start: number, data: Float32Array): void {
    if (start < 0 || start * 4 + data.length > this.targetData.length) {
      throw new Error('target range is outside the particle pool');
    }
    // Snapshot where particles are right now: a morph starts from here, so it
    // can interrupt another morph without popping.
    this.copy(this.pos[0], this.targetA);
    // Write xyz only; w keeps the seed that was copied into positions at init.
    for (let i = 0; i < data.length; i += 4) {
      const o = start * 4 + i;
      this.targetData[o] = data[i]!;
      this.targetData[o + 1] = data[i + 1]!;
      this.targetData[o + 2] = data[i + 2]!;
    }
    this.targetB.needsUpdate = true;
  }

  step(dt: number, time: number, p: SimParams): void {
    p.groups.forEach((g, i) => {
      this.uMorph[i] = g.morph;
      this.uAssemble[i] = g.assemble;
      this.uSpin[i] = g.spin;
      this.uAngle[i] = g.angle;
      this.uBuild[i] = g.build;
      this.uBoundsY[i]!.set(g.boundsY[0], g.boundsY[1]);
      this.uCenter[i]!.copy(g.center);
    });
    p.emitters.forEach((e, i) => this.uEmitters[i]?.copy(e));
    const u = this.velMat.uniforms;
    u.tPos!.value = this.pos[0].texture;
    u.tVel!.value = this.vel[0].texture;
    u.uPull!.value = p.pull;
    u.uStagger!.value = p.stagger;
    u.uSpring!.value = p.spring;
    u.uBaseDamping!.value = p.baseDamping;
    u.uNoise!.value = p.noise;
    u.uTime!.value = time;
    u.uDt!.value = dt;
    u.uPointer!.value = p.pointer;
    u.uPointerRadius!.value = p.pointerRadius;
    u.uPointerStrength!.value = p.pointerStrength;
    u.uShockOrigin!.value = p.shockOrigin;
    u.uShockTime!.value = p.shockTime;
    u.uShockStrength!.value = p.shockStrength;
    u.uShockSpeed!.value = p.shockSpeed;
    u.uShockDecay!.value = p.shockDecay;
    u.uShockWidth!.value = p.shockWidth;
    u.uMaxSpeed!.value = p.maxSpeed;
    this.pass.render(this.gl, this.velMat, this.vel[1]);
    this.vel.reverse();

    const pu = this.posMat.uniforms;
    pu.tPos!.value = this.pos[0].texture;
    pu.tVel!.value = this.vel[0].texture;
    pu.uDt!.value = dt;
    this.pass.render(this.gl, this.posMat, this.pos[1]);
    this.pos.reverse();
  }

  dispose(): void {
    for (const t of [...this.pos, ...this.vel, this.targetA]) t.dispose();
    this.targetB.dispose();
    this.groupTex.dispose();
    this.velMat.dispose();
    this.posMat.dispose();
    this.copyMat.dispose();
    this.pass.dispose();
  }
}
