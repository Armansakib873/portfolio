/**
 * Invisible hit volume around a station's hero object: hover loosens the
 * particles into a swirling cloud (pointer field pushes them), leaving snaps
 * them back; optional click handler. Active only while idle at the station.
 */
import { useCursor } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { useState } from 'react';
import { useWorld } from '../state/useWorld';
import type { StationId, Vec3 } from './layout';
import { swarm } from './particles/swarmHandle';

interface Props {
  station: StationId;
  position: Vec3;
  radius: number;
  onClick?: () => void;
}

export function HeroHover({ station, position, radius, onClick }: Props) {
  const [hovered, setHovered] = useState(false);
  const active = useWorld((s) => s.state.mode === 'idle' && s.state.station === station);
  useCursor(hovered && active && !!onClick);

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (!active) return;
    setHovered(true);
    swarm.current?.assembleGroup('hero', 0.3, 0.35);
  };
  const out = () => {
    if (!hovered) return;
    setHovered(false);
    swarm.current?.assembleGroup('hero', 1, 0.6);
  };
  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (active && onClick) onClick();
  };

  return (
    <mesh position={[...position]} onPointerOver={over} onPointerOut={out} onClick={click}>
      <sphereGeometry args={[radius, 16, 12]} />
      <meshBasicMaterial visible={false} />
    </mesh>
  );
}
