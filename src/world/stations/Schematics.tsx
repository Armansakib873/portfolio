/**
 * SCHEMATICS (skills): a holographic hex table projects each skill group as
 * a particle shape (atom → cube → brackets → grid). ←/→ morphs between groups,
 * hover explodes the shape.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { AdditiveBlending, DoubleSide, type MeshBasicMaterial } from 'three';
import { skillGroups } from '../../content/skills';
import type { SkillGroup } from '../../content/schema';
import { HeroHover } from '../HeroHover';
import { Stage } from '../Stage';
import { STATIONS, type Vec3 } from '../layout';
import type { ShapeRequest } from '../particles/SwarmRuntime';
import { rasterizeText } from '../particles/targets/raster';
import { useStationItems } from '../stationItems';
import { useStationHero } from '../useStationHero';

const [SX, , SZ] = STATIONS.schematics.position;
const CENTER: Vec3 = [SX, 4.6, SZ];
const TABLE_TOP = 1.1;

async function skillShape(i: number): Promise<ShapeRequest> {
  const g: SkillGroup = skillGroups[i] ?? skillGroups[0]!;
  const key = `skills:${g.id}`;
  switch (g.shape) {
    case 'atom':
      return { key, spec: { kind: 'atom', radius: 2.4 }, offset: CENTER };
    case 'cube':
      return { key, spec: { kind: 'cube', size: 3.2 }, offset: CENTER };
    case 'grid':
      return { key, spec: { kind: 'grid', size: 3.4 }, offset: CENTER };
    case 'brackets': {
      const t = await rasterizeText('</>', 5.2, '600 260px Orbitron');
      return {
        key,
        spec: { kind: 'points2d', points: t.points, pixel: t.pixel, depth: 0.8 },
        offset: CENTER,
      };
    }
  }
}

function HoloTable() {
  const beam = useRef<MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    if (beam.current) beam.current.opacity = 0.1 + Math.sin(clock.elapsedTime * 2.2) * 0.025;
  });
  return (
    <group position={[SX, 0, SZ]}>
      <mesh position-y={TABLE_TOP / 2 + 0.3}>
        <cylinderGeometry args={[2.6, 3, TABLE_TOP, 6]} />
        <meshStandardMaterial color="#3b4758" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position-y={TABLE_TOP + 0.31} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[2.2, 2.45, 6]} />
        <meshBasicMaterial color="#4debff" toneMapped={false} />
      </mesh>
      {/* Projector cone from the table top up to the hologram. */}
      <mesh position-y={TABLE_TOP + 1.7}>
        <cylinderGeometry args={[2.8, 0.7, 2.8, 6, 1, true]} />
        <meshBasicMaterial
          ref={beam}
          color="#4debff"
          transparent
          opacity={0.1}
          side={DoubleSide}
          depthWrite={false}
          blending={AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export default function Schematics() {
  const index = useStationItems((s) => s.index.schematics);
  useStationHero('schematics', index, skillShape);
  return (
    <>
      <Stage station="schematics">
        <HoloTable />
      </Stage>
      <HeroHover station="schematics" position={CENTER} radius={2.8} />
    </>
  );
}
