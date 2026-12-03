/**
 * Warp streaks during station flights: thin additive lines in a tube around
 * the camera that rush past and stretch with `flight.warp`. Invisible at rest.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  type LineSegments,
  type ShaderMaterial,
} from 'three';
import { flight } from '../flight';
import { rng } from '../particles/targets/random';

const DEPTH = 70;

const vert = /* glsl */ `
attribute float aEnd;   // 0 = tail, 1 = head
uniform float uTime;
uniform float uWarp;
varying float vAlpha;
void main() {
  vec3 p = position;
  // Scroll toward the camera (+z in camera space) and wrap around.
  p.z = mod(p.z + uTime * 60.0, ${DEPTH.toFixed(1)}) - ${DEPTH.toFixed(1)};
  p.z -= aEnd * uWarp * 9.0;            // stretch with warp intensity
  vAlpha = (1.0 - aEnd) * smoothstep(-${DEPTH.toFixed(1)}, -10.0, p.z);
  gl_Position = projectionMatrix * vec4(p, 1.0); // already in camera space
}`;

const frag = /* glsl */ `
uniform float uWarp;
varying float vAlpha;
void main() {
  float a = vAlpha * uWarp;
  gl_FragColor = vec4(vec3(0.55, 0.95, 1.0) * a * 1.4, a);
}`;

export function WarpStreaks({ count = 360 }: { count?: number }) {
  const lines = useRef<LineSegments>(null);
  const mat = useRef<ShaderMaterial>(null);

  const geometry = useMemo(() => {
    const pos = new Float32Array(count * 6);
    const end = new Float32Array(count * 2);
    const rand = rng(7); // seeded: render must be pure, and the layout never needs to change
    for (let i = 0; i < count; i++) {
      // Random point in a tube around the view axis, clear of the center.
      const a = rand() * Math.PI * 2;
      const r = 2.5 + rand() * 9;
      const z = -rand() * DEPTH;
      for (let k = 0; k < 2; k++) {
        pos.set([Math.cos(a) * r, Math.sin(a) * r, z], i * 6 + k * 3);
        end[i * 2 + k] = k;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('aEnd', new BufferAttribute(end, 1));
    return g;
  }, [count]);

  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uWarp: { value: 0 } }), []);

  useFrame((state) => {
    const l = lines.current;
    if (!l || !mat.current) return;
    l.visible = flight.warp > 0.01;
    mat.current.uniforms.uTime!.value = state.clock.elapsedTime;
    mat.current.uniforms.uWarp!.value = flight.warp;
  });

  return (
    <lineSegments ref={lines} geometry={geometry} frustumCulled={false} visible={false}>
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        depthTest={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </lineSegments>
  );
}
