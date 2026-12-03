/**
 * Station stand-ins: one platform per outer station plus the glowing floor
 * paths from the core. Replaced station by station in Phases 5–6.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Mesh } from 'three';
import { GlowPath } from '../objects/GlowPath';
import { STATIONS, STATION_IDS, type StationId } from '../layout';

function Platform({ id }: { id: StationId }) {
  const st = STATIONS[id];
  const beacon = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (beacon.current) {
      beacon.current.position.y = 2 + Math.sin(clock.elapsedTime * 1.5 + st.position[0]) * 0.2;
    }
  });
  return (
    <group position={[...st.position]}>
      <mesh position-y={0.3}>
        <cylinderGeometry args={[6, 6.4, 0.6, 48]} />
        <meshStandardMaterial color="#1a2230" roughness={0.5} metalness={0.6} />
      </mesh>
      <mesh position-y={0.62} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[5.7, 5.85, 64]} />
        <meshBasicMaterial color={st.accent} toneMapped={false} />
      </mesh>
      <mesh ref={beacon}>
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
