/**
 * Phase 1 stand-ins: a glowing core, one platform per station and floor paths.
 * Replaced station by station in later phases.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group, Mesh } from 'three';
import { STATIONS, STATION_IDS, type StationId } from '../layout';
import { useTuning } from '../tuning';

function CoreStandIn() {
  const rings = useRef<Group>(null);
  const emissive = useTuning((s) => s.coreEmissive);
  useFrame((_, dt) => {
    const g = rings.current;
    if (!g) return;
    g.children.forEach((c, i) => {
      c.rotation.x += dt * (0.3 + i * 0.25);
      c.rotation.y += dt * (0.2 + i * 0.15);
    });
  });
  return (
    <group position={[0, 3, 0]}>
      <mesh>
        <icosahedronGeometry args={[1, 2]} />
        <meshStandardMaterial
          color="#000"
          emissive="#4debff"
          emissiveIntensity={emissive}
          toneMapped={false}
        />
      </mesh>
      <group ref={rings}>
        {[1.8, 2.4, 3].map((r) => (
          <mesh key={r}>
            <torusGeometry args={[r, 0.035, 8, 96]} />
            <meshStandardMaterial
              color="#000"
              emissive="#4debff"
              emissiveIntensity={emissive * 0.6}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Platform({ id }: { id: StationId }) {
  const st = STATIONS[id];
  const beacon = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    if (beacon.current)
      beacon.current.position.y = 2 + Math.sin(clock.elapsedTime * 1.5 + st.position[0]) * 0.2;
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

/** Thin emissive strip on the floor from the core to a station. */
function Path({ id }: { id: StationId }) {
  const [x, , z] = STATIONS[id].position;
  const len = Math.hypot(x, z) - 10;
  const angle = Math.atan2(x, z);
  return (
    <mesh position={[x / 2, 0.02, z / 2]} rotation={[-Math.PI / 2, 0, angle]}>
      <planeGeometry args={[0.12, len]} />
      <meshBasicMaterial color="#4debff" transparent opacity={0.55} toneMapped={false} />
    </mesh>
  );
}

export function Placeholders() {
  const outer = STATION_IDS.filter((id) => id !== 'core');
  return (
    <>
      <CoreStandIn />
      {outer.map((id) => (
        <Platform key={id} id={id} />
      ))}
      {outer.map((id) => (
        <Path key={`p-${id}`} id={id} />
      ))}
    </>
  );
}
