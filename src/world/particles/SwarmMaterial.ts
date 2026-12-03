import { AdditiveBlending, Color, ShaderMaterial, Vector3 } from 'three';
import renderFrag from './shaders/render.frag.glsl';
import renderVert from './shaders/render.vert.glsl';

export type SwarmMaterial = ShaderMaterial & {
  uniforms: {
    tPos: { value: unknown };
    tVel: { value: unknown };
    uSize: { value: number };
    uViewportHeight: { value: number };
    uFocus: { value: number };
    uDof: { value: number };
    uPointer: { value: Vector3 };
    uPointerRadius: { value: number };
    uColor: { value: Color };
    uIntensity: { value: number };
  };
};

/** Additive, depth-test-only point material for the swarm. */
export function createSwarmMaterial(pointer: Vector3): SwarmMaterial {
  return new ShaderMaterial({
    vertexShader: renderVert,
    fragmentShader: renderFrag,
    uniforms: {
      tPos: { value: null },
      tVel: { value: null },
      uSize: { value: 0.05 },
      uViewportHeight: { value: 1 },
      uFocus: { value: 15 },
      uDof: { value: 0.08 },
      uPointer: { value: pointer },
      uPointerRadius: { value: 2 },
      uColor: { value: new Color('#4debff') },
      uIntensity: { value: 1.6 },
    },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    toneMapped: false,
  }) as SwarmMaterial;
}
