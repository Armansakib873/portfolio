import { Canvas } from '@react-three/fiber';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AgXToneMapping, type WebGLRenderer } from 'three';
import { TIER_SETTINGS } from '../lib/device';
import { useQuality } from '../state/useQuality';
import { bootLog, bootReady } from '../ui/bootScreen';
import { CameraRig } from './CameraRig';
import { Environment } from './Environment';
import { Lighting } from './Lighting';
import { PostFX } from './PostFX';
import { Swarm } from './particles/Swarm';
import { Placeholders } from './stations/Placeholders';
import { STATIONS } from './layout';

// Dev-only tooling. The ternary on import.meta.env.DEV is statically removed in
// production builds, so leva and the stats panel never reach the prod bundle.
const DevTools = import.meta.env.DEV ? lazy(() => import('./DevTools')) : null;

let contextLosses = 0;

function onCreated(gl: WebGLRenderer) {
  gl.toneMapping = AgXToneMapping;
  bootLog('COMPILING SHADERS…');
  const canvas = gl.domElement;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    contextLosses += 1;
    // A second loss in one session means the GPU is struggling: go 2D.
    if (contextLosses >= 2) useQuality.getState().setMode('simple');
  });
  // Wait two frames so the first real frame is on screen before ENTER appears.
  requestAnimationFrame(() => requestAnimationFrame(bootReady));
}

function usePageVisible(): boolean {
  const [visible, setVisible] = useState(() => !document.hidden);
  useEffect(() => {
    const on = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return visible;
}

export function WorldCanvas() {
  const tier = useQuality((s) => s.tier);
  const visible = usePageVisible();
  const settings = TIER_SETTINGS[tier === 'fallback' ? 'low' : tier];
  const start = STATIONS.core.camera;

  return (
    <Canvas
      // Pause the loop completely while the tab is hidden.
      frameloop={visible ? 'always' : 'never'}
      dpr={[1, settings.dpr]}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ position: [...start.position], fov: start.fov, near: 0.1, far: 300 }}
      onCreated={({ gl }) => onCreated(gl)}
    >
      <Environment />
      <Lighting />
      <Placeholders />
      <Swarm />
      <CameraRig />
      <PostFX tier={tier} />
      {DevTools && (
        <Suspense fallback={null}>
          <DevTools />
        </Suspense>
      )}
    </Canvas>
  );
}
