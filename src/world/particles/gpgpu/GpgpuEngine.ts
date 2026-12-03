/**
 * WebGL2 GPGPU particle engine: ping-pong float render targets for velocity
 * and position, plus a start-shape snapshot (A) and an end-shape texture (B).
 */
import {
  DataTexture,
  FloatType,
  NearestFilter,
  RGBAFormat,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type TextureDataType,
  type WebGLRenderer,
} from 'three';
import copyFrag from '../shaders/copy.frag.glsl';
import positionFrag from '../shaders/position.frag.glsl';
import quadVert from '../shaders/quad.vert.glsl';
import velocityFrag from '../shaders/velocity.frag.glsl';
import type { ParticleEngine, SimParams } from '../ParticleEngine';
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

export class GpgpuEngine implements ParticleEngine {
  readonly count: number;
  private readonly pass = new FullscreenPass();
  private readonly pos: Pair;
  private readonly vel: Pair;
  private readonly targetA: WebGLRenderTarget;
  private targetB: DataTexture;
  private readonly velMat: ShaderMaterial;
  private readonly posMat: ShaderMaterial;
  private readonly copyMat: ShaderMaterial;
  private readonly boundsY = new Vector2(0, 1);

  /**
   * @param init xyzw per particle (size² × 4). w is replaced with a random seed.
   * @param type FloatType when EXT_color_buffer_float exists, else HalfFloatType.
   */
  constructor(
    private readonly gl: WebGLRenderer,
    readonly size: number,
    init: Float32Array,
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

    const seeded = Float32Array.from(init);
    for (let i = 3; i < seeded.length; i += 4) seeded[i] = Math.random();
    this.targetB = dataTexture(seeded, size);

    this.copyMat = material(copyFrag, { tSource: { value: null } });
    this.velMat = material(velocityFrag, {
      tPos: { value: null },
      tVel: { value: null },
      tTargetA: { value: this.targetA.texture },
      tTargetB: { value: this.targetB },
      uMorph: { value: 1 },
      uStagger: { value: 0.6 },
      uBoundsY: { value: this.boundsY },
      uAssemble: { value: 0 },
      uSpring: { value: 10 },
      uBaseDamping: { value: 0.8 },
      uNoise: { value: 4 },
      uTime: { value: 0 },
      uDt: { value: 0 },
      uCenter: { value: null },
      uPointer: { value: null },
      uPointerRadius: { value: 2 },
      uPointerStrength: { value: 40 },
      uShockOrigin: { value: null },
      uShockTime: { value: -1 },
      uShockStrength: { value: 60 },
      uMaxSpeed: { value: 30 },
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

  setTargets(targets: Float32Array, boundsY: [number, number]): void {
    if (targets.length !== this.count * 4)
      throw new Error('target count does not match engine size');
    // Snapshot where particles are right now: the morph starts from here, so a
    // new morph can interrupt an old one without any popping.
    this.copy(this.pos[0], this.targetA);
    this.targetB.dispose();
    this.targetB = dataTexture(targets, this.size);
    this.velMat.uniforms.tTargetB!.value = this.targetB;
    this.boundsY.set(boundsY[0], boundsY[1]);
  }

  step(dt: number, time: number, p: SimParams): void {
    const u = this.velMat.uniforms;
    u.tPos!.value = this.pos[0].texture;
    u.tVel!.value = this.vel[0].texture;
    u.uMorph!.value = p.morph;
    u.uStagger!.value = p.stagger;
    u.uAssemble!.value = p.assemble;
    u.uSpring!.value = p.spring;
    u.uBaseDamping!.value = p.baseDamping;
    u.uNoise!.value = p.noise;
    u.uTime!.value = time;
    u.uDt!.value = dt;
    u.uCenter!.value = p.center;
    u.uPointer!.value = p.pointer;
    u.uPointerRadius!.value = p.pointerRadius;
    u.uPointerStrength!.value = p.pointerStrength;
    u.uShockOrigin!.value = p.shockOrigin;
    u.uShockTime!.value = p.shockTime;
    u.uShockStrength!.value = p.shockStrength;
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
    this.velMat.dispose();
    this.posMat.dispose();
    this.copyMat.dispose();
    this.pass.dispose();
  }
}
