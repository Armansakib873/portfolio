/**
 * The energy core: an original gyroscopic design. Emissive inner sphere,
 * a wireframe shell, three gyro rings on different axes and an outer ring of
 * hexagonal segments. Click (or Space) sends a pulse through the whole hall.
 */
import { useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Object3D,
  type Group,
  type InstancedMesh,
  type MeshStandardMaterial,
  type PointLight,
} from 'three';
import { CORE_POSITION, emitPulse, onPulse } from '../events';
import { useTuning } from '../tuning';
import { CORE_VEC, coreDim } from './coreDim';

const CYAN = '#4debff';
const HEX_COUNT = 24;
const HEX_RADIUS = 3.4;
const dummy = new Object3D();

export function Core() {
  const inner = useRef<MeshStandardMaterial>(null);
  const shell = useRef<Group>(null);
  const gyros = useRef<Group>(null);
  const hexes = useRef<InstancedMesh>(null);
  const light = useRef<PointLight>(null);
  const pulse = useRef(0);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  useEffect(
    () =>
      onPulse((e) => {
        pulse.current = Math.min(2, pulse.current + e.strength);
      }),
    [],
  );

  // Hex segments: placed once, the parent group rotates them.
  useLayoutEffect(() => {
    const mesh = hexes.current;
    if (!mesh) return;
    for (let i = 0; i < HEX_COUNT; i++) {
      const a = (i / HEX_COUNT) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * HEX_RADIUS, 0, Math.sin(a) * HEX_RADIUS);
      // Face each hex plate outward from the core.
      dummy.rotation.set(0, -a, Math.PI / 2);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame(({ camera }, dt) => {
    // Exponential decay: the pulse flares instantly and fades in ~1 s.
    pulse.current *= Math.exp(-dt * 3);
    const p = pulse.current;
    // Away from the hub the core steps back: dimmer, so it never competes with
    // the station in front of the camera.
    const dim = coreDim(camera.position.distanceTo(CORE_VEC));
    const base = useTuning.getState().coreEmissive * dim;
    if (inner.current) inner.current.emissiveIntensity = base * (1 + p * 2.5);
    if (light.current) light.current.intensity = 60 * dim * (1 + p * 1.5);
    if (shell.current) {
      shell.current.rotation.y += dt * 0.25;
      shell.current.rotation.x += dt * 0.1;
    }
    gyros.current?.children.forEach((c, i) => {
      const s = (1 + p) * (0.35 + i * 0.2);
      c.rotation.x += dt * s * (i % 2 ? 1 : -1);
      c.rotation.y += dt * s * 0.6;
    });
    if (hexes.current) hexes.current.rotation.y -= dt * (0.12 + p * 0.4);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    emitPulse(1);
  };

  return (
    <group position={[...CORE_POSITION]}>
      <pointLight ref={light} color={CYAN} intensity={60} distance={40} decay={2} />
      <mesh>
        <icosahedronGeometry args={[0.9, 4]} />
        <meshStandardMaterial
          ref={inner}
          color="#000"
          emissive={CYAN}
          emissiveIntensity={4}
          toneMapped={false}
        />
      </mesh>
      <group ref={shell}>
        <mesh>
          <icosahedronGeometry args={[1.25, 1]} />
          <meshBasicMaterial color={CYAN} wireframe transparent opacity={0.35} toneMapped={false} />
        </mesh>
      </group>
      <group ref={gyros}>
        {[1.75, 2.15, 2.55].map((r, i) => (
          <mesh key={r} rotation={[i * 1.1, i * 0.7, 0]}>
            <torusGeometry args={[r, 0.028, 8, 128]} />
            <meshStandardMaterial
              color="#000"
              emissive={i === 1 ? '#ffb347' : CYAN}
              emissiveIntensity={2.2}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
      <instancedMesh ref={hexes} args={[undefined, undefined, HEX_COUNT]}>
        <cylinderGeometry args={[0.26, 0.26, 0.08, 6]} />
        <meshStandardMaterial
          color="#0e1622"
          metalness={0.6}
          roughness={0.55}
          emissive="#4debff"
          emissiveIntensity={0.05}
        />
      </instancedMesh>
      {/* Invisible, generous hit target so the core is easy to click. */}
      <mesh
        onClick={onClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[2.2, 16, 16]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}
