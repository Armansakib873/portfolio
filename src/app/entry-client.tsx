import '@fontsource/orbitron/600.css';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource-variable/inter';
import '../styles/index.css';

import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { useQuality } from '../state/useQuality';
import { useWorld } from '../state/useWorld';
import { bootLog, wireSkip3d } from '../ui/bootScreen';
import { LiveContent } from '../ui/LiveContent';
import { getMeta } from './meta';
import { initRouter } from './router';
import { normalizePath, stateToRoute, stripBase } from './routes';

const content = document.getElementById('root')!;
// Prerendered pages have markup to hydrate; the dev server only has a placeholder comment.
// Hydrate only if the served HTML matches this URL's route (a misconfigured host
// may serve the home page for every path); otherwise render fresh.
const served = (content.firstElementChild as HTMLElement | null)?.dataset.route;
if (served && served === normalizePath(stripBase(location.pathname)))
  hydrateRoot(content, <LiveContent />);
else {
  content.replaceChildren();
  createRoot(content).render(<LiveContent />);
}

initRouter();
// Dev server has no prerendered <title>; production pages already carry one.
if (!document.title) document.title = getMeta(stateToRoute(useWorld.getState().state)).title;
useQuality.getState().init();

let worldRoot: Root | null = null;

async function syncWorld() {
  const { mode } = useQuality.getState();
  if (mode === '3d' && !worldRoot) {
    bootLog('LOADING WORLD MODULES…');
    const { World } = await import('../world/World');
    // Mode may have changed while the chunk was loading.
    if (useQuality.getState().mode !== '3d' || worldRoot) return;
    worldRoot = createRoot(document.getElementById('world')!);
    worldRoot.render(<World />);
    useWorld.getState().setWorldActive(true);
  } else if (mode === 'simple') {
    if (worldRoot) {
      worldRoot.unmount();
      worldRoot = null;
      useWorld.getState().setWorldActive(false);
    }
    // No boot sequence in simple mode.
    useWorld.getState().dispatch({ type: 'ENTER' });
    document.documentElement.classList.add('entered');
  }
}

wireSkip3d(() => useQuality.getState().setMode('simple'));
useQuality.subscribe((s, prev) => {
  if (s.mode !== prev.mode) void syncWorld();
});
void syncWorld();
