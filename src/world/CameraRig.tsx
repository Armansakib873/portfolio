/**
 * Camera rig (plan 6.5): arcing GSAP flights between station waypoints, damped
 * mouse parallax at rest, a slow idle orbit after 20 s without input and a
 * short shake on core pulses. Reduced motion: flights become a short
 * fade-cut; no parallax, orbit or shake.
 */
import { useFrame, useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { CatmullRomCurve3, PerspectiveCamera, Vector3 } from 'three';
import { prefersReducedMotion } from '../lib/device';
import { arcMidpoint, flightDuration, type V3 } from '../lib/flightPath';
import { useWorld } from '../state/useWorld';
import { onPulse } from './events';
import { flight, input } from './flight';
import { detailCamera, STATIONS } from './layout';

const IDLE_MS = 20_000;
const tmp = new Vector3();
const right = new Vector3();
const up = new Vector3();
const fromLook = new Vector3();
const toLook = new Vector3();

/** Fade overlay for reduced-motion cuts (styled in index.css). */
function fade(on: boolean) {
  document.getElementById('fade')?.classList.toggle('on', on);
}

export function CameraRig() {
  const get = useThree((s) => s.get);
  const mode = useWorld((s) => s.state.mode);
  const target = useWorld((s) => s.state.target);
  const dispatch = useWorld((s) => s.dispatch);
  // Resting pose; parallax and orbit are applied on top of it.
  const base = useRef(new Vector3());
  const look = useRef(new Vector3());
  const flying = useRef(false);
  const parallax = useRef(new Vector3());
  const orbit = useRef(0);

  // Snap to the starting station (deep links start where the URL points).
  useLayoutEffect(() => {
    const camera = get().camera;
    const wp = STATIONS[useWorld.getState().state.station].camera;
    base.current.set(...wp.position);
    look.current.set(...wp.lookAt);
    camera.position.copy(base.current);
    if (camera instanceof PerspectiveCamera) {
      camera.fov = wp.fov;
      camera.updateProjectionMatrix();
    }
  }, [get]);

  useEffect(() => {
    if (mode !== 'transit' || !target) return;
    const camera = get().camera;
    const wp = STATIONS[target].camera;
    flying.current = true;
    // The flight starts from wherever parallax/orbit left the camera; reset both
    // so the resting pose at the destination is exact.
    parallax.current.set(0, 0, 0);
    orbit.current = 0;

    if (prefersReducedMotion()) {
      fade(true);
      const t = setTimeout(() => {
        base.current.set(...wp.position);
        look.current.set(...wp.lookAt);
        camera.position.copy(base.current);
        flying.current = false;
        fade(false);
        dispatch({ type: 'ARRIVE' });
      }, 180);
      return () => clearTimeout(t);
    }

    const from = camera.position.toArray() as V3;
    const to: V3 = [...wp.position];
    const curve = new CatmullRomCurve3([
      new Vector3(...from),
      new Vector3(...arcMidpoint(from, to)),
      new Vector3(...to),
    ]);
    fromLook.copy(look.current);
    toLook.set(...wp.lookAt);
    const state = { t: 0 };
    const tween = gsap.to(state, {
      t: 1,
      duration: flightDuration(from, to),
      ease: 'power3.inOut',
      onUpdate: () => {
        curve.getPoint(state.t, camera.position);
        look.current.lerpVectors(fromLook, toLook, state.t);
        flight.warp = Math.sin(Math.PI * state.t);
      },
      onComplete: () => {
        base.current.copy(camera.position);
        flying.current = false;
        flight.warp = 0;
        dispatch({ type: 'ARRIVE' });
      },
    });
    return () => {
      tween.kill();
      flight.warp = 0;
    };
  }, [mode, target, get, dispatch]);

  // Project detail: push in on the object; closing pulls back to the station pose.
  const station = useWorld((s) => s.state.station);
  const detail = mode === 'detail';
  const wasDetail = useRef(false);
  useEffect(() => {
    if (mode === 'transit') return;
    if (!detail && !wasDetail.current) return;
    wasDetail.current = detail;
    const wp = detail ? detailCamera(station) : STATIONS[station].camera;
    const [x, y, z] = wp.position;
    const [lx, ly, lz] = wp.lookAt;
    const duration = prefersReducedMotion() ? 0.01 : 1.1;
    const tl = gsap.timeline();
    tl.to(base.current, { x, y, z, duration, ease: 'power3.inOut' }, 0);
    tl.to(look.current, { x: lx, y: ly, z: lz, duration, ease: 'power3.inOut' }, 0);
    return () => {
      tl.kill();
    };
  }, [detail, mode, station]);

  // Core pulse → short camera shake (never in reduced motion).
  const shake = useRef(0);
  const idleShown = useRef(false);
  useEffect(
    () =>
      onPulse((e) => {
        if (!prefersReducedMotion()) shake.current = Math.min(1.5, shake.current + e.strength);
      }),
    [],
  );

  useFrame(({ camera, pointer, clock }, dt) => {
    // HUD "standby" indicator while the idle orbit runs (class toggled on change only).
    const idleNow = !flying.current && performance.now() - input.last > IDLE_MS;
    if (idleNow !== idleShown.current) {
      idleShown.current = idleNow;
      document.documentElement.classList.toggle('idle', idleNow);
    }

    if (!flying.current && !prefersReducedMotion()) {
      // Damped parallax: shift the camera slightly with the pointer.
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
      tmp
        .copy(right)
        .multiplyScalar(pointer.x * 0.9)
        .addScaledVector(up, pointer.y * 0.5);
      parallax.current.lerp(tmp, 1 - Math.exp(-dt * 3));

      // Idle orbit: drift around the look point; ease back fast on any input.
      const idle = performance.now() - input.last > IDLE_MS;
      orbit.current = idle ? orbit.current + dt * 0.06 : orbit.current * Math.exp(-dt * 4);

      tmp.copy(base.current).sub(look.current);
      tmp.applyAxisAngle(camera.up, orbit.current);
      camera.position.copy(look.current).add(tmp).add(parallax.current);
      // Scroll pull: the camera leans a little along with the swarm.
      camera.position.addScaledVector(flight.pull, 0.25);
    }

    // Shake by jittering the look target (not the position, so the pose never drifts).
    shake.current *= Math.exp(-dt * 4);
    if (shake.current > 0.01) {
      const t = clock.elapsedTime;
      const k = shake.current * 0.14;
      tmp.set(Math.sin(t * 47) * k, Math.sin(t * 53 + 1) * k, Math.sin(t * 61 + 2) * k);
      camera.lookAt(tmp.add(look.current));
    } else {
      camera.lookAt(look.current);
    }
  });

  return null;
}
