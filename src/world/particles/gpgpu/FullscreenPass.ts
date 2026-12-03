import {
  Color,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  type ShaderMaterial,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';

const tmpColor = new Color();

/**
 * Draws one material over a whole render target. This is how GPGPU works in
 * WebGL: each output pixel is one particle, and the fragment shader is the
 * per-particle update function.
 */
export class FullscreenPass {
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly mesh: Mesh;

  constructor() {
    this.mesh = new Mesh(new PlaneGeometry(2, 2));
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);
  }

  render(gl: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget): void {
    this.mesh.material = material;
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(target);
    gl.render(this.scene, this.camera);
    gl.setRenderTarget(prev);
  }

  /** Fill a target with zeros (used for the initial velocity). */
  clear(gl: WebGLRenderer, target: WebGLRenderTarget): void {
    const prev = gl.getRenderTarget();
    gl.getClearColor(tmpColor);
    const alpha = gl.getClearAlpha();
    gl.setRenderTarget(target);
    gl.setClearColor(0x000000, 0);
    gl.clear(true, false, false);
    gl.setClearColor(tmpColor, alpha);
    gl.setRenderTarget(prev);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}
