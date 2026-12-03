/**
 * Station stand-ins: one platform per outer station plus the glowing floor
 * paths from the core. Replaced station by station in Phases 5–6.
 */
import { useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useRef, useState } from 'react';
import { navigateTo } from '../../app/router';
import type { Mesh } from 'three';
import { GlowPath } from '../objects/GlowPath';
import { STATIONS, STATION_IDS, type StationId } from '../layout';

function Platform({ id }: { id: StationId }) {
  const st = STATIONS[id];
  const beacon = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);
  const go = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    navigateTo(st.path);
  };
  useFrame(({ clock }) => {
    if (beacon.current) {
      beacon.current.position.y = 2 + Math.sin(clock.elapsedTime * 1.5 + st.position[0]) * 0.2;
    }
  });
  return (
    <group
      position={[...st.position]}
      onClick={go}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <mesh position-y={0.3}>
        <cylinderGeometry args={[6, 6.4, 0.6, 48]} />
        <meshStandardMaterial color="#1a2230" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position-y={0.62} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[5.7, 5.85, 64]} />
        <meshBasicMaterial color={st.accent} toneMapped={false} />
      </mesh>
      {/* The Assembly Line builds its own object where the beacon would float. */}
      <mesh ref={beacon} visible={id !== 'assembly'}>
        <octahedronGeometry args={[0.5]} />
        <meshStandardMaterial
          color="#000"
          emissive={st.accent}
          emissiveIntensity={2.5}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export function Placeholders() {
  const outer = STATION_IDS.filter((id) => id !== 'core');
  return (
    <>
      {outer.map((id) => (
        <Platform key={id} id={id} />
      ))}
      {outer.map((id) => (
        <GlowPath key={`p-${id}`} id={id} />
      ))}
    </>
  );
}
