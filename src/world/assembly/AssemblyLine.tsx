/**
 * Assembly Line station: three robotic arms around the platform, the build
 * controller, and an invisible hit volume for hover-disperse / click-to-open.
 */
import { useCursor } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useState } from 'react';
import { navigateTo } from '../../app/router';
import { useWorld } from '../../state/useWorld';
import { CAM_SWING, STATIONS } from '../layout';
import { swarm } from '../particles/swarmHandle';
import { assemblyBus } from './bus';
import { BUILD_HEIGHT } from './projectShapes';
import { Stage } from '../Stage';
import { RoboticArm } from './RoboticArm';
import { projectAt, useAssembly } from './useAssembly';
import { useBuildController } from './useBuildController';

const ARM_RING = 4.9;
const PLATFORM_TOP = 0.6;
// Angles from the camera direction (outward, swung like the camera): none
// blocks the front view or crowds the foreground.
const ARM_ANGLES = [70, 180, 290].map((d) => (d * Math.PI) / 180 + CAM_SWING);

function armBases(): [number, number, number][] {
  const [x, , z] = STATIONS.assembly.position;
  const len = Math.hypot(x, z) || 1;
  const ox = x / len;
  const oz = z / len;
  return ARM_ANGLES.map((a) => {
    // Rotate the outward direction by a around Y.
    const dx = ox * Math.cos(a) - oz * Math.sin(a);
    const dz = ox * Math.sin(a) + oz * Math.cos(a);
    return [x + dx * ARM_RING, PLATFORM_TOP, z + dz * ARM_RING];
  });
}

const BASES = armBases();

export default function AssemblyLine() {
  useBuildController();
  const [hovered, setHovered] = useState(false);
  const built = useAssembly((s) => s.built);
  const mode = useWorld((s) => s.state.mode);
  const station = useWorld((s) => s.state.station);
  const interactive = built && mode === 'idle' && station === 'assembly';
  useCursor(hovered && interactive);

  // Hover: the finished object loosens into a cloud that swirls around the cursor.
  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    setHovered(true);
    if (!interactive) return;
    assemblyBus.hover = true;
    swarm.current?.assembleGroup('hero', 0.3, 0.35);
  };
  const out = () => {
    setHovered(false);
    if (!assemblyBus.hover) return;
    assemblyBus.hover = false;
    swarm.current?.assembleGroup('hero', 1, 0.6);
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!interactive) return;
    out();
    navigateTo(`/projects/${projectAt(useAssembly.getState().index).slug}`);
  };

  const [x, , z] = STATIONS.assembly.position;
  return (
    <>
      <Stage station="assembly">
        {BASES.map((b, i) => (
          <RoboticArm key={i} index={i} base={b} />
        ))}
      </Stage>
      <mesh position={[x, BUILD_HEIGHT, z]} onPointerOver={over} onPointerOut={out} onClick={click}>
        <sphereGeometry args={[2.8, 16, 12]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </>
  );
}
