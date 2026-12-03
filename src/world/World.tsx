/** Lazy root of the 3D experience: canvas + HUD. Loaded only in 3D mode. */
import { Hud } from '../ui/Hud';
import { useWorldInput } from './useWorldInput';
import { WorldCanvas } from './WorldCanvas';

export function World() {
  useWorldInput();
  return (
    <>
      <WorldCanvas />
      <Hud />
      {/* Reduced-motion flights cut through this instead of flying. */}
      <div id="fade" aria-hidden="true" />
    </>
  );
}
