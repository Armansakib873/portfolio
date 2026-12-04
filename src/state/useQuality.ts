import { create } from 'zustand';
import { detectCapabilities, guessTier, type Capabilities, type Tier } from '../lib/device';
import { KEYS, storage } from '../lib/storage';

export type ViewMode = '3d' | 'simple';

interface QualityStore {
  caps: Capabilities | null;
  tier: Tier;
  /** User picked the tier by hand; auto-tiering must not override it. */
  tierLocked: boolean;
  mode: ViewMode;
  init: () => void;
  setTier: (t: Tier, byUser?: boolean) => void;
  setMode: (m: ViewMode) => void;
}

const TIERS: Tier[] = ['high', 'medium', 'low', 'fallback'];
const isTier = (v: string | null): v is Tier => !!v && (TIERS as string[]).includes(v);

/** Expose the active tier for smoke tests and on-device debugging. */
function applyTier(t: Tier) {
  document.documentElement.dataset.tier = t;
}

function applyModeClass(mode: ViewMode) {
  document.documentElement.classList.toggle('simple', mode === 'simple');
  document.documentElement.classList.toggle('mode-3d', mode === '3d');
  // In 3D mode the 2D content is visually hidden; make it inert so keyboard
  // focus never lands on invisible links. The HUD carries the same content.
  const root = document.getElementById('root');
  if (root) root.inert = mode === '3d';
}

/** ?mode=simple or ?mode=3d in the URL (one-off override, not persisted). */
function forcedMode(): ViewMode | null {
  const m = /[?&]mode=(simple|3d)/.exec(location.search);
  return m ? (m[1] as ViewMode) : null;
}

export const useQuality = create<QualityStore>((set, get) => ({
  caps: null,
  tier: 'medium',
  tierLocked: false,
  mode: 'simple',
  init: () => {
    const caps = detectCapabilities();
    const saved = storage.get(KEYS.tier);
    const tier = isTier(saved) && caps.webgl2 ? saved : guessTier(caps);
    const savedMode = forcedMode() ?? storage.get(KEYS.mode);
    const wants3d = savedMode ? savedMode === '3d' : !caps.reducedData;
    const mode: ViewMode = caps.webgl2 && tier !== 'fallback' && wants3d ? '3d' : 'simple';
    applyModeClass(mode);
    applyTier(tier);
    set({ caps, tier, tierLocked: isTier(saved), mode });
  },
  setTier: (t, byUser = false) => {
    if (!byUser && get().tierLocked) return;
    if (byUser) storage.set(KEYS.tier, t);
    applyTier(t);
    set({ tier: t, tierLocked: get().tierLocked || byUser });
    if (t === 'fallback') get().setMode('simple');
  },
  setMode: (m) => {
    const caps = get().caps;
    const mode: ViewMode = m === '3d' && caps?.webgl2 ? '3d' : 'simple';
    storage.set(KEYS.mode, mode);
    applyModeClass(mode);
    set({ mode, tier: mode === '3d' && get().tier === 'fallback' ? 'low' : get().tier });
  },
}));
