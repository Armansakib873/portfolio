/** Backdrop, fog and floor. Haze cones and reflections arrive in Phase 3. */
import { Grid } from '@react-three/drei';
import { useTuning } from './tuning';

const BG = '#05080f';

export function Environment() {
  const fogDensity = useTuning((s) => s.fogDensity);
  return (
    <>
      <color attach="background" args={[BG]} />
      <fogExp2 attach="fog" args={[BG, fogDensity]} />
      <mesh rotation-x={-Math.PI / 2} receiveShadow={false}>
        <circleGeometry args={[120, 64]} />
        <meshStandardMaterial color="#0a0f18" roughness={0.85} metalness={0.25} />
      </mesh>
      <Grid
        position-y={0.01}
        infiniteGrid
        cellSize={1}
        cellThickness={0.5}
        cellColor="#0e2430"
        sectionSize={6}
        sectionThickness={1}
        sectionColor="#16465a"
        fadeDistance={90}
        fadeStrength={1.5}
      />
    </>
  );
}
