/**
 * Connects the world to the audio engine:
 * - unlock + enable synchronously inside the user's gesture (ENTER click,
 *   SOUND toggle): zustand subscribers run inside set(), so still in the gesture
 * - hum and servo beds while sound is on
 * - one-shots for pulse, transit, project/item switches, build complete,
 *   panel open, transmit, and HUD hovers
 */
import { useEffect } from 'react';
import { prefersReducedMotion } from '../lib/device';
import { useAudio } from '../state/useAudio';
import { useWorld } from '../state/useWorld';
import { assemblyBus } from '../world/assembly/bus';
import { useAssembly } from '../world/assembly/useAssembly';
import { onPulse } from '../world/events';
import { useStationItems } from '../world/stationItems';
import { startHum, startServo } from './beds';
import { audio } from './engine';
import { blip, chime, pulse, whoosh } from './voices';

function applyPrefs() {
  const { unlocked, soundOn } = useAudio.getState();
  if (!unlocked) return;
  audio.unlock();
  audio.setEnabled(soundOn);
}

export function useAudioBridge(): void {
  // Preferences → engine (inside the gesture), and diagnostics for tests.
  useEffect(() => {
    applyPrefs();
    const unsub = useAudio.subscribe(applyPrefs);
    const mark = () => (document.documentElement.dataset.audio = audio.state);
    mark();
    const off = audio.onChange(mark);
    return () => {
      unsub();
      off();
    };
  }, []);

  // Continuous beds follow the engine state; servo level follows the arms.
  useEffect(() => {
    let hum: ReturnType<typeof startHum> = null;
    let servo: ReturnType<typeof startServo> = null;
    let raf = 0;
    const loop = () => {
      const s = useWorld.getState().state;
      const here = s.station === 'assembly' && s.mode !== 'transit';
      const speed = assemblyBus.servo.reduce((a, b) => a + b, 0) / 6;
      servo?.set(here ? Math.min(1, speed) : 0);
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      if (audio.state === 'running' && !hum) {
        hum = startHum();
        servo = startServo();
        raf = requestAnimationFrame(loop);
      } else if (audio.state !== 'running' && hum) {
        hum.stop();
        servo?.stop();
        hum = servo = null;
        cancelAnimationFrame(raf);
      }
    };
    sync();
    const off = audio.onChange(sync);
    const vis = () => audio.suspend(document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => {
      off();
      document.removeEventListener('visibilitychange', vis);
      cancelAnimationFrame(raf);
      hum?.stop();
      servo?.stop();
    };
  }, []);

  // World events → one-shots.
  useEffect(() => {
    const offPulse = onPulse((e) => pulse(e.strength));
    const offWorld = useWorld.subscribe((s, prev) => {
      const a = s.state;
      const b = prev.state;
      if (a.mode === 'transit' && (b.mode !== 'transit' || a.target !== b.target)) {
        whoosh(prefersReducedMotion() ? 0.35 : 1.9);
      }
      if (a.mode === 'detail' && b.mode !== 'detail') blip(1.5);
    });
    const offBuilt = useAssembly.subscribe((s, prev) => {
      if (s.built && !prev.built) chime(true);
      if (s.index !== prev.index) blip(0.8);
    });
    const offItems = useStationItems.subscribe((s, prev) => {
      if (s.index !== prev.index) blip(0.8);
    });
    return () => {
      offPulse();
      offWorld();
      offBuilt();
      offItems();
    };
  }, []);

  // HUD micro-sounds: hover ticks (throttled) and the transmit chime.
  useEffect(() => {
    const root = document.getElementById('world');
    if (!root) return;
    let last = 0;
    let lastEl: Element | null = null;
    const over = (e: PointerEvent) => {
      const el = (e.target as Element).closest('button, a, .station-label');
      if (!el || el === lastEl) return;
      lastEl = el;
      const now = performance.now();
      if (now - last < 80) return;
      last = now;
      blip(1.2);
    };
    const click = (e: MouseEvent) => {
      if ((e.target as Element).closest('.transmit')) chime(true);
    };
    root.addEventListener('pointerover', over);
    root.addEventListener('click', click);
    return () => {
      root.removeEventListener('pointerover', over);
      root.removeEventListener('click', click);
    };
  }, []);
}
