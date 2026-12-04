/**
 * World input (plan 3.2): 1–5 jump to stations, ←/→ step through stations
 * (at the Assembly Line: through projects; Enter opens one), Esc goes back
 * (closes a project first), Space pulses the core, one
 * wheel notch = next/previous station (debounced), horizontal swipe on touch.
 * Every input also resets the idle timer used by the camera's idle orbit.
 */
import { useEffect } from 'react';
import { useWorld } from '../state/useWorld';
import { openCurrentProject, stepProject } from './assembly/projectNav';
import { emitPulse } from './events';
import { input } from './flight';
import { STATION_IDS } from './layout';
import { isItemStation, useStationItems } from './stationItems';

const WHEEL_DEBOUNCE_MS = 600;
const WHEEL_MIN_DELTA = 30; // ignore tiny trackpad jitter
const SWIPE_MIN_PX = 50;

/** Next/previous station in nav order, from where the visitor is heading. */
export function stepStation(dir: 1 | -1): void {
  const { state, dispatch } = useWorld.getState();
  if (state.mode === 'boot') return;
  const here = state.queued ?? state.target ?? state.station;
  const i = STATION_IDS.indexOf(here);
  const next = STATION_IDS[(i + dir + STATION_IDS.length) % STATION_IDS.length]!;
  dispatch({ type: 'GO', to: next });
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
    let lastWheel = 0;
    const onWheel = (e: WheelEvent) => {
      input.mark();
      const now = performance.now();
      if (Math.abs(e.deltaY) < WHEEL_MIN_DELTA || now - lastWheel < WHEEL_DEBOUNCE_MS) return;
      lastWheel = now;
      stepStation(e.deltaY > 0 ? 1 : -1);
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
