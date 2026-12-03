import { useEffect } from 'react';
import { useWorld } from '../state/useWorld';
import { STATION_IDS } from './layout';

/** Keyboard: 1–5 jump to stations, Esc goes back. Ignored while typing in a field. */
export function useWorldKeys(): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const { dispatch, state } = useWorld.getState();
      if (state.mode === 'boot') return;
      const n = Number(e.key);
      const id = STATION_IDS[n - 1];
      if (id) dispatch({ type: 'GO', to: id });
      else if (e.key === 'Escape') dispatch({ type: 'BACK' });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
