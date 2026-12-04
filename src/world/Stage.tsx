/**
 * Station props that "build" with the journey: they grow up out of the
 * platform while the visitor flies toward the station (or stands there) and
 * fold back down when they leave, so arriving feels like the station
 * assembling around you. Scales around the station's floor point.
 */
import { useFrame } from '@react-three/fiber';
import { useRef, type ReactNode } from 'react';
import type { Group } from 'three';
import { prefersReducedMotion } from '../lib/device';
import { useWorld } from '../state/useWorld';
import { STATIONS, type StationId } from './layout';

export function Stage({ station, children }: { station: StationId; children: ReactNode }) {
  const pivot = useRef<Group>(null);
  const scale = useRef(0.001);
  const [x, , z] = STATIONS[station].position;

  useFrame((_, dt) => {
    const { mode, station: at, target } = useWorld.getState().state;
    const wanted =
      mode !== 'boot' && (mode === 'transit' ? target === station : at === station) ? 1 : 0;
    const g = pivot.current;
    if (!g) return;
    if (prefersReducedMotion()) {
      scale.current = wanted;
    } else {
      // Grow a little slower than a flight so the build finishes on arrival.
      const rate = wanted ? 2.2 : 3.5;
      scale.current += (wanted - scale.current) * (1 - Math.exp(-dt * rate));
    }
    const s = Math.max(scale.current, 0.001);
    g.visible = s > 0.01;
    // Rise out of the floor: full width early, height follows (eased).
    g.scale.set(Math.min(1, s * 1.6), s * s * (3 - 2 * s), Math.min(1, s * 1.6));
  });

  return (
    <group position={[x, 0, z]}>
      <group ref={pivot} scale={0.001} visible={false}>
        <group position={[-x, 0, -z]}>{children}</group>
      </group>
    </group>
  );
}
