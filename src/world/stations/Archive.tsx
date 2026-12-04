/**
 * ARCHIVE (about / timeline): a double-helix hologram of particles with one
 * glowing node per timeline entry along a strand. Selecting an entry (←/→ or
 * clicking a node) turns the helix so that node faces the camera; nodes and
 * particles rotate together (hero group `angle`).
 */
import { useCursor } from '@react-three/drei';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useRef, useState } from 'react';
import type { Group, Mesh } from 'three';
import { timeline } from '../../content/timeline';
import type { TimelineEntry } from '../../content/schema';
import { angleDelta } from '../../lib/ik';
import { prefersReducedMotion } from '../../lib/device';
import { STATIONS, type Vec3 } from '../layout';
import { Stage } from '../Stage';
import { swarm } from '../particles/swarmHandle';
import type { ShapeRequest } from '../particles/SwarmRuntime';
import { helixAngle } from '../particles/targets/procedural';
import { useStationItems } from '../stationItems';
import { useArrivedAt, useStationHero } from '../useStationHero';

const [AX, , AZ] = STATIONS.archive.position;
const CENTER: Vec3 = [AX, 4.2, AZ];
const R = 2.6;
const HEIGHT = 6;
const TURNS = 1.5;
/** World angle (atan2(z, x) convention, like the nodes) pointing at the station camera. */
const [CAMX, , CAMZ] = STATIONS.archive.camera.position;
const FACING = Math.atan2(CAMZ - AZ, CAMX - AX);

const HELIX: ShapeRequest = {
  key: 'archive-helix',
  spec: { kind: 'helix', radius: R, height: HEIGHT, turns: TURNS },
  offset: CENTER,
};
const helixShape = () => HELIX;

/** Node i sits on strand A at an evenly spaced height (oldest at the bottom). */
function nodeLocal(i: number): { angle: number; pos: Vec3 } {
  const n = timeline.length;
  const t = 1 - (i + 0.5) / n; // newest entry (index 0) at the top
  const angle = helixAngle(t, TURNS);
  return { angle, pos: [Math.cos(angle) * R, (t - 0.5) * HEIGHT, Math.sin(angle) * R] };
}

const COLORS: Record<TimelineEntry['kind'], string> = {
  work: '#ffb347',
  education: '#4debff',
  milestone: '#ffffff',
};

function Node({ i, active }: { i: number; active: boolean }) {
  const mesh = useRef<Mesh>(null);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);
  const entry = timeline[i]!;
  useFrame((_, dt) => {
    const m = mesh.current;
    if (!m) return;
    m.rotation.y += dt * (active ? 2 : 0.6);
    const s = active ? 1.9 : hovered ? 1.4 : 1;
    m.scale.setScalar(m.scale.x + (s - m.scale.x) * Math.min(1, dt * 8));
  });
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    useStationItems.getState().set('archive', i);
  };
  return (
    <mesh
      ref={mesh}
      position={nodeLocal(i).pos}
      onClick={click}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <octahedronGeometry args={[0.2]} />
      <meshStandardMaterial
        color="#000"
        emissive={COLORS[entry.kind]}
        emissiveIntensity={active ? 4 : 1.6}
        toneMapped={false}
      />
    </mesh>
  );
}

export default function Archive() {
  const index = useStationItems((s) => s.index.archive);
  const here = useArrivedAt('archive');
  // The helix turns itself (below), so no camera-facing rotation here.
  useStationHero('archive', index, helixShape, { faceCamera: false });
  const group = useRef<Group>(null);
  const rot = useRef({ angle: 0 });

  // Turn the helix so the selected node faces the camera (shortest way round).
  useEffect(() => {
    // Rotation θ around Y moves local angle a to world angle a − θ.
    const goal = nodeLocal(index).angle - FACING;
    const r = rot.current;
    const to = r.angle + angleDelta(r.angle, goal);
    const tween = gsap.to(r, {
      angle: to,
      duration: prefersReducedMotion() ? 0.01 : 1.2,
      ease: 'power3.inOut',
    });
    return () => {
      tween.kill();
    };
  }, [index]);

  useFrame(() => {
    if (group.current) group.current.rotation.y = rot.current.angle;
    if (here) swarm.current?.setAngle('hero', rot.current.angle);
  });

  return (
    <Stage station="archive">
      <group position={[...CENTER]}>
        {/* Helix axis. */}
        <mesh>
          <cylinderGeometry args={[0.03, 0.03, HEIGHT + 0.8, 6]} />
          <meshBasicMaterial color="#4debff" transparent opacity={0.35} toneMapped={false} />
        </mesh>
        <group ref={group}>
          {timeline.map((t, i) => (
            <Node key={t.id} i={i} active={i === index} />
          ))}
        </group>
      </group>
    </Stage>
  );
}
