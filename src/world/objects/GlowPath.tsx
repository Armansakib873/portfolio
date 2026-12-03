/** Floor path from the core to a station, with light pulses flowing outward. */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { AdditiveBlending, Color, type ShaderMaterial } from 'three';
import { STATIONS, type StationId } from '../layout';

const vert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

const frag = /* glsl */ `
uniform vec3 uColor;
uniform float uTime;
uniform float uLength;
varying vec2 vUv;
void main() {
  float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;          // soft sides
  float core = smoothstep(0.0, 0.6, edge);
  // Dashes every 3 units, travelling at 4 units/s.
  float dash = smoothstep(0.75, 1.0, fract(vUv.y * uLength / 3.0 - uTime * 4.0 / 3.0));
  float a = core * (0.35 + dash * 1.6);
  gl_FragColor = vec4(uColor * a, a);
}`;

const INNER = 5; // start just outside the core's floor glow
const OUTER = 6.6; // stop at the station platform's edge

export function GlowPath({ id }: { id: StationId }) {
  const mat = useRef<ShaderMaterial>(null);
  const [x, , z] = STATIONS[id].position;
  const dist = Math.hypot(x, z);
  const len = dist - INNER - OUTER;
  const mid = INNER + len / 2;
  const angle = Math.atan2(x, z);
  const uniforms = useMemo(
    () => ({
      uColor: { value: new Color('#4debff') },
      uTime: { value: 0 },
      uLength: { value: len },
    }),
    [len],
  );

  useFrame((state) => {
    if (mat.current) mat.current.uniforms.uTime!.value = state.clock.elapsedTime;
  });

  return (
    // Plane's local +Y points along the path after these rotations.
    <mesh
      position={[(x / dist) * mid, 0.03, (z / dist) * mid]}
      rotation={[-Math.PI / 2, 0, angle + Math.PI]}
    >
      <planeGeometry args={[0.35, len]} />
      <shaderMaterial
        ref={mat}
        vertexShader={vert}
        fragmentShader={frag}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  );
}
