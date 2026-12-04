/**
 * World input (plan 3.2): 1–5 jump to stations, ←/→ step through stations
 * (at the Assembly Line: through projects; Enter opens one), Esc goes back
 * (closes a project first), Space pulses the core, scrolling pulls the swarm
 * toward the next/previous station and launches the trip past a threshold,
 * horizontal swipe on touch.
 * Every input also resets the idle timer used by the camera's idle orbit.
 */
import { useEffect } from 'react';
import { useWorld } from '../state/useWorld';
import { openCurrentProject, stepProject } from './assembly/projectNav';
import { emitPulse } from './events';
import { input, wheel } from './flight';
import { STATION_IDS, type StationId } from './layout';
import { isItemStation, useStationItems } from './stationItems';

const SWIPE_MIN_PX = 50;

/** The station one step forward/back in nav order from where the visitor is heading. */
export function neighborStation(dir: 1 | -1): StationId {
  const { state } = useWorld.getState();
  const here = state.queued ?? state.target ?? state.station;
  const i = STATION_IDS.indexOf(here);
  return STATION_IDS[(i + dir + STATION_IDS.length) % STATION_IDS.length]!;
}

/** Next/previous station in nav order, from where the visitor is heading. */
export function stepStation(dir: 1 | -1): void {
  const { state, dispatch } = useWorld.getState();
  if (state.mode === 'boot') return;
  dispatch({ type: 'GO', to: neighborStation(dir) });
}

export function useWorldInput(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      input.mark();
      const el = e.target as HTMLElement | null;
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const { dispatch, state } = useWorld.getState();
      if (state.mode === 'boot') return;
      const id = STATION_IDS[Number(e.key) - 1];
      if (id && e.key !== ' ') dispatch({ type: 'GO', to: id });
      else if (e.key === 'Escape') dispatch({ type: 'BACK' });
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const atAssembly =
          state.station === 'assembly' && (state.mode === 'idle' || state.mode === 'detail');
        if (atAssembly) stepProject(dir);
        else if (state.mode === 'idle' && isItemStation(state.station)) {
          useStationItems.getState().step(state.station, dir);
        } else stepStation(dir);
      } else if (
        e.key === 'Enter' &&
        state.station === 'assembly' &&
        state.mode === 'idle' &&
        !el?.closest('button, a')
      ) {
        openCurrentProject();
      }
      // Space pulses the core (unless a button has focus: Space clicks it).
      else if (e.key === ' ' && state.station === 'core' && !el?.closest('button, a')) {
        e.preventDefault();
        emitPulse(1);
      }
    };

    const world = document.getElementById('world');
    // Scroll builds up a pull toward the next station (the swarm leans that
    // way, see Swarm.tsx); past the threshold the journey launches. Letting go
    // springs the pull back.
    const onWheel = (e: WheelEvent) => {
      input.mark();
      const mode = useWorld.getState().state.mode;
      if (mode === 'boot' || mode === 'transit') return;
      // Reversing direction starts a fresh pull instead of cancelling slowly.
      if (Math.sign(e.deltaY) !== Math.sign(wheel.acc)) wheel.acc = 0;
      wheel.acc += e.deltaY;
      wheel.last = performance.now();
      if (Math.abs(wheel.acc) >= wheel.THRESHOLD) {
        const dir = wheel.acc > 0 ? 1 : -1;
        wheel.acc = 0;
        stepStation(dir);
      }
    };

    let start: { x: number; y: number } | null = null;
    const onTouchStart = (e: TouchEvent) => {
      input.mark();
      const t = e.touches[0];
      start = t && e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      const t = e.changedTouches[0];
      if (!start || !t) return;
      const dx = t.clientX - start.x;
      const dy = t.clientY - start.y;
      start = null;
      if (Math.abs(dx) > SWIPE_MIN_PX && Math.abs(dx) > Math.abs(dy) * 1.5) {
        // Swipe left = go forward, like turning a page.
        stepStation(dx < 0 ? 1 : -1);
      }
    };
    const onMove = () => input.mark();

    window.addEventListener('keydown', onKey);
    window.addEventListener('pointermove', onMove, { passive: true });
    world?.addEventListener('wheel', onWheel, { passive: true });
    world?.addEventListener('touchstart', onTouchStart, { passive: true });
    world?.addEventListener('touchend', onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointermove', onMove);
      world?.removeEventListener('wheel', onWheel);
      world?.removeEventListener('touchstart', onTouchStart);
      world?.removeEventListener('touchend', onTouchEnd);
    };
  }, []);
}
