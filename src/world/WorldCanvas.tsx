import { Canvas } from '@react-three/fiber';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AgXToneMapping, type WebGLRenderer } from 'three';
import { TIER_SETTINGS } from '../lib/device';
import { useQuality } from '../state/useQuality';
import { bootLog } from '../ui/bootScreen';
import { BootBenchmark } from './BootBenchmark';
import { CameraReadout } from './CameraReadout';
import { CameraRig } from './CameraRig';
import { Environment } from './Environment';
import { CoreGlow } from './fx/CoreGlow';
import { WarpStreaks } from './fx/WarpStreaks';
import { Core } from './objects/Core';
import { Lighting } from './Lighting';
import { PostFX } from './PostFX';
import { Swarm } from './particles/Swarm';
import { Placeholders } from './stations/Placeholders';
import { STATIONS } from './layout';
import { StationLabels } from './StationLabels';

// Dev-only tooling. The ternary on import.meta.env.DEV is statically removed in
// production builds, so leva and the stats panel never reach the prod bundle.
const DevTools = import.meta.env.DEV ? lazy(() => import('./DevTools')) : null;

// Each station is its own chunk, loaded after the hub (plan 8.3).
const AssemblyLine = lazy(() => import('./assembly/AssemblyLine'));
const Schematics = lazy(() => import('./stations/Schematics'));
const Archive = lazy(() => import('./stations/Archive'));
const Comms = lazy(() => import('./stations/Comms'));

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
      aria-hidden="true"
      // Pause the loop completely while the tab is hidden.
      frameloop={visible ? 'always' : 'never'}
      dpr={[1, settings.dpr]}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      camera={{ position: [...start.position], fov: start.fov, near: 0.1, far: 300 }}
      onCreated={({ gl }) => onCreated(gl)}
    >
      <Environment />
      <Lighting />
      <Core />
      <CoreGlow />
      <Placeholders />
      <Suspense fallback={null}>
        <AssemblyLine />
        <Schematics />
        <Archive />
        <Comms />
      </Suspense>
      <StationLabels />
      <WarpStreaks count={tier === 'low' ? 160 : 360} />
      <Swarm />
      <CameraRig />
      <CameraReadout />
      <BootBenchmark />
      <PostFX tier={tier} />
      {DevTools && (
        <Suspense fallback={null}>
          <DevTools />
        </Suspense>
      )}
    </Canvas>
  );
}
