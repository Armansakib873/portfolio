import { useEffect, useSyncExternalStore } from 'react';
import { navigateTo } from '../app/router';
import { stateToRoute } from '../app/routes';
import { useQuality } from '../state/useQuality';
import { useWorld } from '../state/useWorld';
import { SiteContent } from './SiteContent';

/**
 * "Switch to 3D" for simple mode. Rendered only after mount: the prerendered
 * HTML has no such button, and showing it during hydration would mismatch.
 * Hidden when the device can't run the 3D world (no WebGL2).
 */
const noopSubscribe = () => () => {};

function Switch3D() {
  const mode = useQuality((s) => s.mode);
  const webgl2 = useQuality((s) => s.caps?.webgl2 ?? false);
  const setMode = useQuality((s) => s.setMode);
  // false on the server and during hydration, true afterwards.
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  if (!hydrated || mode !== 'simple' || !webgl2) return null;
  return (
    <button type="button" className="switch-3d" onClick={() => setMode('3d')}>
      <span aria-hidden="true">◆</span> Switch to 3D
    </button>
  );
}

/** Client wrapper: binds the content layer to the world state. */
export function LiveContent() {
  const state = useWorld((s) => s.state);
  const route = stateToRoute(state);
  const key = route.slug ?? route.station;

  // In simple mode each "page" should start at the top, like a real navigation.
  useEffect(() => {
    if (document.documentElement.classList.contains('simple')) window.scrollTo(0, 0);
  }, [key]);

  return (
    <>
      <SiteContent route={route} onNavigate={navigateTo} />
      {/* After the content in DOM order: "Skip to content" stays the first Tab stop. */}
      <Switch3D />
    </>
  );
}
