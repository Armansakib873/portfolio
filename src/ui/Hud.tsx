/**
 * HUD overlay (plan 2.4): wordmark, station readout with live camera
 * coordinates and clock, transit banner, settings, station nav and hints.
 * 3D-anchored labels and focus brackets live in world/StationLabels.tsx.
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
import { ProjectCard } from './ProjectCard';
import { ProjectPanel } from './ProjectPanel';
import { StationCard } from './StationCard';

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
  'pointer-events-auto border border-core/30 bg-navy/40 px-3 py-1.5 tracking-widest uppercase transition hover:border-core hover:text-core';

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
    <div className="hud hud-scanlines pointer-events-none fixed inset-0 z-10 flex flex-col justify-between font-mono text-xs text-ink select-text">
      <div className="flex items-start justify-between gap-4">
        <p className="tracking-[0.3em] text-core">{profile.wordmark}</p>
        <div className="text-right leading-relaxed">
          <p
            id="hud-station"
            className="font-display text-sm tracking-widest text-white"
            aria-live="polite"
          >
            {transit ? `TRANSIT → ${st.label}` : st.label}
          </p>
          <p className="text-ink/60">
            {st.code} · <span id="hud-coords">X 0.0 Y 0.0 Z 0.0</span>
          </p>
          <p className="text-ink/60">
            <Clock />
          </p>
          <p className="standby" aria-hidden="true">
            ◉ STANDBY · AUTO-ORBIT
          </p>
        </div>
      </div>

      <ProjectCard />
      <StationCard />
      <ProjectPanel />

      {transit && (
        <div className="transit-banner" aria-hidden="true">
          <span>TRANSIT</span>
          <span className="arrow">→</span>
          <span className="dest">{st.label}</span>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <p className="hidden text-center tracking-widest text-ink/70 md:block" aria-hidden="true">
          {route.station === 'assembly'
            ? '← → SWITCH PROJECT · ENTER / CLICK TO EXPLORE · 1–5 STATIONS · ESC BACK'
            : route.station === 'core'
              ? '1–5 · ← → · SCROLL TO TRAVEL · ESC BACK'
              : '← → SWITCH ITEM · SCROLL TO TRAVEL · 1–5 STATIONS · ESC BACK'}
          {route.station === 'core' ? ' · CLICK THE CORE / SPACE TO PULSE' : ''}
        </p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn} onClick={toggleSound} aria-pressed={soundOn}>
              Sound: {soundOn ? 'On' : 'Off'}
            </button>
            <label className="pointer-events-auto flex items-center gap-2 border border-core/30 bg-navy/40 px-3 py-1.5 tracking-widest uppercase">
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
                      aria-label={`${STATIONS[id].navLabel} (${STATIONS[id].label})`}
                      className={`${btn} ${active ? 'border-core bg-core/10 text-core' : ''}`}
                    >
                      <span className="text-gold">{i + 1}</span>
                      <span className="hidden sm:inline"> {STATIONS[id].navLabel}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </div>
    </div>
  );
}
