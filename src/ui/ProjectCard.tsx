/**
 * HUD card for the project on the Assembly Line: code, title, year, tags,
 * summary, "explore" and ‹ › switching. Shows build status while printing.
 */
import { projects } from '../content/projects';
import { useWorld } from '../state/useWorld';
import { openCurrentProject, stepProject } from '../world/assembly/projectNav';
import { projectAt, useAssembly } from '../world/assembly/useAssembly';

export function ProjectCard() {
  const mode = useWorld((s) => s.state.mode);
  const station = useWorld((s) => s.state.station);
  const index = useAssembly((s) => s.index);
  const built = useAssembly((s) => s.built);
  if (station !== 'assembly' || mode !== 'idle') return null;
  const p = projectAt(index);

  return (
    <section className="project-card pointer-events-auto" aria-labelledby="project-card-title">
      <p className="flex items-center justify-between font-mono text-[11px] tracking-widest">
        <span className="text-core">
          {p.code} · {p.year}
        </span>
        <span className={built ? 'text-core' : 'text-alert'} aria-live="polite">
          {built ? 'BUILD COMPLETE' : 'BUILDING…'}
        </span>
      </p>
      {/* Keyed by project so the content re-animates on every switch. */}
      <div key={p.slug} className="card-swap flex flex-col gap-2">
        <h2 id="project-card-title" className="font-display text-xl tracking-wider text-white">
          {p.title}
        </h2>
        <p className="text-sm text-ink/80">{p.summary}</p>
        <ul className="flex flex-wrap gap-1.5" aria-label="Stack">
          {p.stack.map((s) => (
            <li key={s} className="border border-core/40 px-1.5 py-0.5 text-[10px] text-core">
              {s}
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-1 flex items-center gap-2">
        <button
          type="button"
          className="card-btn"
          onClick={() => stepProject(-1)}
          aria-label="Previous project"
        >
          ‹
        </button>
        <span className="font-mono text-[11px] text-ink/60">
          {index + 1} / {projects.length}
        </span>
        <button
          type="button"
          className="card-btn"
          onClick={() => stepProject(1)}
          aria-label="Next project"
        >
          ›
        </button>
        <button type="button" className="card-btn ml-auto" onClick={openCurrentProject}>
          Click to explore
        </button>
      </div>
    </section>
  );
}
