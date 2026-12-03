/** localStorage wrapper that never throws (private mode, SSR, disabled storage). */
export const storage = {
  get(key: string): string | null {
    try {
      return typeof localStorage === 'undefined' ? null : localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      /* ignore */
    }
  },
};

export const KEYS = {
  mode: 'forge:mode',
  tier: 'forge:tier',
  sound: 'forge:sound',
  bench: 'forge:bench',
} as const;
