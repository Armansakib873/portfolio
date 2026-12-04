/**
 * Fake volumetrics around the core: an additive light shaft rising from it,
 * a glow pool on the floor, and a ripple ring that rolls outward on pulse.
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  type Mesh,
  type MeshBasicMaterial,
  type ShaderMaterial,
} from 'three';
import { CORE_POSITION, onPulse } from '../events';
import { CORE_VEC, coreDim } from '../objects/coreDim';

const shaftVert = /* glsl */ `
varying vec2 vUv;
varying float vFacing;
void main() {
  vUv = uv;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vec3 n = normalize(normalMatrix * normal);
  // Bright where the surface faces the camera, fading at the silhouette.
  vFacing = abs(dot(n, normalize(-mv.xyz)));
  gl_Position = projectionMatrix * mv;
}`;

const shaftFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uTime;
varying vec2 vUv;
varying float vFacing;
void main() {
  float fade = pow(1.0 - vUv.y, 1.6);              // fade toward the top
  float flicker = 0.9 + 0.1 * sin(uTime * 3.0 + vUv.y * 12.0);
  float a = pow(vFacing, 2.5) * fade * flicker * uIntensity;
  gl_FragColor = vec4(uColor * a, a);
}`;

const poolFrag = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = pow(max(1.0 - d, 0.0), 2.5) * uIntensity;
  gl_FragColor = vec4(uColor * a, a);
}`;

const poolVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

export function CoreGlow() {
  const shaft = useRef<ShaderMaterial>(null);
  const pool = useRef<ShaderMaterial>(null);
  const ripple = useRef<Mesh>(null);
  const rippleMat = useRef<MeshBasicMaterial>(null);
  const pulse = useRef(0);
  const rippleT = useRef(-1);

  const shaftUniforms = useMemo(
    () => ({
      uColor: { value: new Color('#4debff') },
      uIntensity: { value: 0.35 },
      uTime: { value: 0 },
    }),
    [],
  );
  const poolUniforms = useMemo(
    () => ({ uColor: { value: new Color('#4debff') }, uIntensity: { value: 0.45 } }),
    [],
  );

  useEffect(
    () =>
      onPulse((e) => {
        pulse.current = Math.min(2, pulse.current + e.strength);
        rippleT.current = 0;
      }),
    [],
  );

  useFrame((state, dt) => {
    pulse.current *= Math.exp(-dt * 2.5);
    const p = pulse.current;
    const dim = coreDim(state.camera.position.distanceTo(CORE_VEC));
    if (shaft.current) {
      shaft.current.uniforms.uTime!.value = state.clock.elapsedTime;
      shaft.current.uniforms.uIntensity!.value = 0.35 * dim * (1 + p * 2);
    }
    if (pool.current) pool.current.uniforms.uIntensity!.value = 0.45 * dim * (1 + p * 2);

    // Ripple: expands at the same speed as the particle shockwave (16 u/s).
    const mesh = ripple.current;
    if (!mesh || !rippleMat.current) return;
    if (rippleT.current < 0) {
      mesh.visible = false;
      return;
    }
    rippleT.current += dt;
    const t = rippleT.current;
    mesh.visible = t < 2.2;
    mesh.scale.setScalar(0.5 + t * 16);
    rippleMat.current.opacity = Math.max(0, 1 - t / 2.2) * 0.9;
    if (t >= 2.2) rippleT.current = -1;
  });

  const [cx, cy, cz] = CORE_POSITION;
  return (
    <>
      <mesh position={[cx, cy + 5.5, cz]}>
        <cylinderGeometry args={[3.4, 0.9, 11, 40, 1, true]} />
        <shaderMaterial
          ref={shaft}
          vertexShader={shaftVert}
          fragmentShader={shaftFrag}
          uniforms={shaftUniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[cx, 0.03, cz]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[16, 16]} />
        <shaderMaterial
          ref={pool}
          vertexShader={poolVert}
          fragmentShader={poolFrag}
          uniforms={poolUniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={ripple} position={[cx, 0.05, cz]} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.97, 1, 128]} />
        <meshBasicMaterial
          ref={rippleMat}
          color="#7df3ff"
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </>
  );
}
