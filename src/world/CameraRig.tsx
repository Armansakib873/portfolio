/**
 * Moves the camera between station waypoints. Phase 1: straight GSAP tween.
 * Phase 4 replaces it with arcing curve flights, parallax and idle orbit.
 */
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import { prefersReducedMotion } from '../lib/device';
import { useWorld } from '../state/useWorld';
import { STATIONS } from './layout';

export function CameraRig() {
  // Read the camera through get() inside effects: three.js objects are mutable
  // by design, and this keeps React's hook-immutability rules satisfied.
  const get = useThree((s) => s.get);
  const lookAt = useRef(new Vector3());
  const mode = useWorld((s) => s.state.mode);
  const target = useWorld((s) => s.state.target);
  const dispatch = useWorld((s) => s.dispatch);

  // Snap to the starting station (deep links start where the URL points).
  useLayoutEffect(() => {
    const camera = get().camera;
    const wp = STATIONS[useWorld.getState().state.station].camera;
    camera.position.set(...wp.position);
    lookAt.current.set(...wp.lookAt);
    if (camera instanceof PerspectiveCamera) {
      camera.fov = wp.fov;
      camera.updateProjectionMatrix();
    }
  }, [get]);

  useEffect(() => {
    if (mode !== 'transit' || !target) return;
    const camera = get().camera;
    const wp = STATIONS[target].camera;
    const duration = prefersReducedMotion() ? 0.3 : 1.9;
    const [x, y, z] = wp.position;
    const [lx, ly, lz] = wp.lookAt;
    const tl = gsap.timeline({ onComplete: () => dispatch({ type: 'ARRIVE' }) });
    tl.to(camera.position, { x, y, z, duration, ease: 'power3.inOut' }, 0);
    tl.to(lookAt.current, { x: lx, y: ly, z: lz, duration, ease: 'power3.inOut' }, 0);
    return () => {
      tl.kill();
    };
  }, [mode, target, get, dispatch]);

  useFrame(({ camera }) => {
    camera.lookAt(lookAt.current);
  });

  return null;
}
