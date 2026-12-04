/**
 * HUD card for the content stations: the selected skill group, timeline entry
 * or contact channel, with ‹ › switching. Real DOM text (selectable, readable).
 */
import { useState, type ReactNode } from 'react';
import { channels } from '../content/contact';
import { skillGroups } from '../content/skills';
import { timeline } from '../content/timeline';
import { useWorld } from '../state/useWorld';
import {
  isItemStation,
  ITEM_COUNTS,
  useStationItems,
  type ItemStation,
} from '../world/stationItems';

function Frame({
  station,
  index,
  heading,
  meta,
  children,
}: {
  station: ItemStation;
  index: number;
  heading: string;
  meta: ReactNode;
  children: ReactNode;
}) {
  const step = useStationItems((s) => s.step);
  return (
    <section className="station-card pointer-events-auto" aria-labelledby="station-card-title">
      {/* Keyed by item so the content re-animates on every switch. */}
      <div key={`${station}-${index}`} className="card-swap flex flex-col gap-2">
        <p className="font-mono text-[11px] tracking-widest text-core">{meta}</p>
        <h2 id="station-card-title" className="font-display text-xl tracking-wider text-white">
          {heading}
        </h2>
        {children}
      </div>
      <div className="mt-1 flex items-center gap-2">
        <button
          type="button"
          className="card-btn"
          onClick={() => step(station, -1)}
          aria-label="Previous"
        >
          ‹
        </button>
        <span className="font-mono text-[11px] text-ink/60">
          {index + 1} / {ITEM_COUNTS[station]}
        </span>
        <button
          type="button"
          className="card-btn"
          onClick={() => step(station, 1)}
          aria-label="Next"
        >
          ›
        </button>
      </div>
    </section>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="card-btn"
      onClick={() => {
        void navigator.clipboard?.writeText(text).then(() => setCopied(true));
      }}
    >
      {copied ? 'Copied' : 'Copy'}
    </button>
  );
}

export function StationCard() {
  const mode = useWorld((s) => s.state.mode);
  const station = useWorld((s) => s.state.station);
  const index = useStationItems((s) => s.index);
  if (mode !== 'idle' || !isItemStation(station)) return null;
  const i = index[station];

  if (station === 'schematics') {
    const g = skillGroups[i]!;
    return (
      <Frame station={station} index={i} heading={g.label} meta={`SKILL MODULE ${i + 1}`}>
        <ul className="flex flex-wrap gap-1.5" aria-label={`${g.label} skills`}>
          {g.skills.map((s) => (
            <li key={s} className="border border-core/40 px-2 py-0.5 text-xs text-ink">
              {s}
            </li>
          ))}
        </ul>
      </Frame>
    );
  }

  if (station === 'archive') {
    const t = timeline[i]!;
    const dates = `${t.start}${t.end ? ` – ${t.end}` : t.kind === 'work' ? ' – present' : ''}`;
    return (
      <Frame
        station={station}
        index={i}
        heading={t.title}
        meta={`${t.kind.toUpperCase()} · ${dates}`}
      >
        <p className="text-sm text-gold">
          {t.org} · {t.place}
        </p>
        <ul className="list-disc pl-4 text-sm text-ink/85">
          {t.points.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      </Frame>
    );
  }

  const c = channels[i]!;
  const external = !c.href.startsWith('mailto:');
  return (
    <Frame station={station} index={i} heading={c.label} meta="CHANNEL OPEN">
      <p className="font-mono text-sm break-all text-ink">{c.value}</p>
      <div className="flex flex-wrap gap-2">
        <a
          className="card-btn transmit"
          href={c.href}
          {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
        >
          Transmit · {c.action}
        </a>
        {c.id === 'email' && <CopyButton text={c.value} />}
      </div>
    </Frame>
  );
}
