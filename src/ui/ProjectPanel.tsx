/**
 * Project detail panel (plan 3.4): slides in from the right while the camera
 * pushes in on the object. Same content as the prerendered /projects/<slug>.
 */
import { useEffect, useRef } from 'react';
import { navigateTo } from '../app/router';
import { withBase } from '../app/routes';
import { getProject } from '../content/projects';
import { useWorld } from '../state/useWorld';
import { stepProject } from '../world/assembly/projectNav';

export function ProjectPanel() {
  const mode = useWorld((s) => s.state.mode);
  const slug = useWorld((s) => s.state.slug);
  const close = useRef<HTMLButtonElement>(null);
  const open = mode === 'detail' && !!slug;
  const p = slug ? getProject(slug) : undefined;

  // Move focus into the panel when it opens (keyboard and screen-reader users).
  useEffect(() => {
    if (open) close.current?.focus({ preventScroll: true });
  }, [open, slug]);

  if (!open || !p) return null;

  return (
    <aside className="project-panel pointer-events-auto" aria-labelledby="panel-title">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[11px] tracking-widest text-core">
          {p.code} · {p.year} · {p.role}
        </p>
        <button
          ref={close}
          type="button"
          className="card-btn"
          onClick={() => navigateTo('/assembly')}
          aria-label="Close project"
        >
          ✕ ESC
        </button>
      </div>
      <h2 id="panel-title" className="font-display text-3xl text-white">
        {p.title}
      </h2>
      <p className="text-ink/90">{p.tagline}</p>
      {[p.media.cover, ...p.media.gallery].map((m) => (
        <img
          key={m.src}
          src={withBase(m.src)}
          alt={m.alt}
          width={m.width ?? 1600}
          height={m.height ?? 900}
          loading="lazy"
          className={`w-full border border-graphite ${(m.height ?? 0) > (m.width ?? 1) ? 'mx-auto max-w-[60%]' : ''}`}
        />
      ))}
      <ul aria-label="Stack" className="flex flex-wrap gap-1.5">
        {p.stack.map((s) => (
          <li key={s} className="border border-core/40 px-2 py-0.5 font-mono text-[11px] text-core">
            {s}
          </li>
        ))}
      </ul>
      {(['problem', 'solution', 'result'] as const).map((k) => (
        <section key={k} className="flex flex-col gap-1">
          <h3 className="font-display text-sm tracking-[0.3em] text-gold uppercase">{k}</h3>
          <p className="text-sm leading-relaxed text-ink/90">{p.caseStudy[k]}</p>
        </section>
      ))}
      {p.metrics && (
        <dl className="grid grid-cols-2 gap-2">
          {p.metrics.map((m) => (
            <div key={m.label} className="border border-graphite p-2">
              <dt className="font-mono text-[10px] text-ink/60 uppercase">{m.label}</dt>
              <dd className="font-display text-lg text-core">{m.value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="flex flex-wrap gap-3 font-mono text-sm">
        {p.links.live && (
          <a className="card-btn" href={p.links.live} target="_blank" rel="noreferrer">
            Live site ↗
          </a>
        )}
        {p.links.repo && (
          <a className="card-btn" href={p.links.repo} target="_blank" rel="noreferrer">
            Source code ↗
          </a>
        )}
      </p>
      <div className="mt-auto flex justify-between pt-2">
        <button type="button" className="card-btn" onClick={() => stepProject(-1)}>
          ‹ Previous
        </button>
        <button type="button" className="card-btn" onClick={() => stepProject(1)}>
          Next ›
        </button>
      </div>
    </aside>
  );
}
