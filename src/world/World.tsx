/** Lazy root of the 3D experience: canvas + HUD. Loaded only in 3D mode. */
import { Hud } from '../ui/Hud';
import { useWorldKeys } from './useWorldKeys';
import { WorldCanvas } from './WorldCanvas';

export function World() {
  useWorldKeys();
  return (
    <>
      <WorldCanvas />
      <Hud />
    </>
  );
}
