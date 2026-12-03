/**
 * Phase 1 HUD: wordmark, station readout, clock, station nav and settings.
 * Anchored 3D labels, focus brackets and transit banner arrive in Phase 4.
 */
import { useEffect, useState } from 'react';
import { navigateTo } from '../app/router';
import { stateToRoute } from '../app/routes';
import { profile } from '../content/profile';
import type { Tier } from '../lib/device';
import { useAudio } from '../state/useAudio';
import { useQuality } from '../state/useQuality';
import { useWorld } from '../state/useWorld';
import { STATIONS, STATION_IDS } from '../world/layout';

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <time dateTime={now.toISOString()}>{now.toLocaleTimeString('en-GB', { hour12: false })}</time>
  );
}

const TIERS: Tier[] = ['high', 'medium', 'low'];
const btn =
  'pointer-events-auto border border-core/30 px-3 py-1.5 tracking-widest uppercase transition hover:border-core hover:text-core';

export function Hud() {
  const state = useWorld((s) => s.state);
  const entered = state.mode !== 'boot';
  const route = stateToRoute(state);
  const st = STATIONS[route.station];
  const transit = state.mode === 'transit';
  const tier = useQuality((s) => s.tier);
  const setTier = useQuality((s) => s.setTier);
  const setMode = useQuality((s) => s.setMode);
  const soundOn = useAudio((s) => s.soundOn);
  const toggleSound = useAudio((s) => s.toggle);

  if (!entered) return null;

  return (
    <div className="hud-scanlines pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-[max(1rem,env(safe-area-inset-top))] font-mono text-xs text-ink select-text">
      <div className="flex items-start justify-between gap-4">
        <p className="tracking-[0.3em] text-core">{profile.wordmark}</p>
        <div className="text-right leading-relaxed">
          <p className="font-display text-sm tracking-widest text-white" aria-live="polite">
            {transit ? `TRANSIT → ${st.label}` : st.label}
          </p>
          <p className="text-ink/60">
            {st.code} · X {st.position[0].toFixed(1)} Z {st.position[2].toFixed(1)}
          </p>
          <p className="text-ink/60">
            <Clock />
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn} onClick={toggleSound} aria-pressed={soundOn}>
            Sound: {soundOn ? 'On' : 'Off'}
          </button>
          <label className="pointer-events-auto flex items-center gap-2 border border-core/30 px-3 py-1.5 tracking-widest uppercase">
            Quality
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as Tier, true)}
              className="bg-navy text-core uppercase"
            >
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          <button type="button" className={btn} onClick={() => setMode('simple')}>
            Simple mode
          </button>
        </div>

        <nav aria-label="Stations">
          <ol className="flex gap-1">
            {STATION_IDS.map((id, i) => {
              const active = route.station === id;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => navigateTo(STATIONS[id].path)}
                    aria-current={active ? 'location' : undefined}
                    className={`${btn} ${active ? 'border-core bg-core/10 text-core' : ''}`}
                  >
                    <span className="text-gold">{i + 1}</span> {STATIONS[id].navLabel}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </div>
    </div>
  );
}
