import { create } from 'zustand';
import { parsePath, stripBase } from '../app/routes';
import { initialState, reduce, type WorldEvent, type WorldState } from './fsm';

interface WorldStore {
  state: WorldState;
  /** True while the 3D world is mounted; otherwise transits resolve instantly. */
  worldActive: boolean;
  dispatch: (e: WorldEvent) => void;
  setWorldActive: (v: boolean) => void;
}

const start = parsePath(typeof location === 'undefined' ? '/' : stripBase(location.pathname));

export const useWorld = create<WorldStore>((set, get) => ({
  state: initialState(start.station, start.slug),
  worldActive: false,
  dispatch: (e) => {
    let next = reduce(get().state, e);
    // Without a camera there is no flight to wait for: arrive immediately.
    while (!get().worldActive && next.mode === 'transit') next = reduce(next, { type: 'ARRIVE' });
    if (next !== get().state) set({ state: next });
  },
  setWorldActive: (v) => set({ worldActive: v }),
}));
