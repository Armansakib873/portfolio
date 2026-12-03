/** Writes live camera coordinates into the HUD (#hud-coords) without React re-renders. */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';

export function CameraReadout() {
  const frame = useRef(0);
  useFrame(({ camera }) => {
    if (++frame.current % 6 !== 0) return; // ~10 Hz is plenty for a readout
    const el = document.getElementById('hud-coords');
    if (!el) return;
    const { x, y, z } = camera.position;
    el.textContent = `X ${x.toFixed(1)}  Y ${y.toFixed(1)}  Z ${z.toFixed(1)}`;
  });
  return null;
}
