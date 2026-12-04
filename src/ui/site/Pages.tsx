/** Page bodies of the 2D site (also the prerendered HTML for every route). */
import { channels } from '../../content/contact';
import { profile } from '../../content/profile';
import { projects } from '../../content/projects';
import type { Project } from '../../content/schema';
import { skillGroups } from '../../content/skills';
import { timeline } from '../../content/timeline';
import { External, Link } from './Link';
import { Picture } from './Picture';

function Chips({ items, label }: { items: string[]; label: string }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label={label}>
      {items.map((s) => (
        <li key={s} className="chip">
          {s}
        </li>
      ))}
    </ul>
  );
}

function ProjectCard({ p, heading = 'h2' }: { p: Project; heading?: 'h2' | 'h3' }) {
  const H = heading;
  return (
    <li className="card flex flex-col gap-3">
      <Picture
        media={p.media.cover}
        className="aspect-video w-full border border-graphite object-cover object-top"
      />
      <p className="eyebrow">
        {p.code} · {p.year}
      </p>
      <H className="font-display text-xl text-white">
        <Link href={`/projects/${p.slug}`} className="site-link stretched">
          {p.title}
        </Link>
      </H>
      <p className="text-ink/85">{p.summary}</p>
      <Chips items={p.stack} label={`${p.title} stack`} />
    </li>
  );
}

export function HomePage() {
  const featured = projects.filter((p) => p.featured);
  return (
    <>
      <section aria-labelledby="h-home" className="hero flex flex-col gap-5">
        <p className="eyebrow text-gold">{profile.role}</p>
        <h1 id="h-home" className="font-display text-4xl leading-tight text-white sm:text-6xl">
          {profile.name}
        </h1>
        <p className="max-w-2xl text-xl text-ink">{profile.positioning}</p>
        <blockquote className="max-w-2xl border-l-2 border-core pl-4 text-ink/85">
          {profile.manifesto}
        </blockquote>
        <p className="flex flex-wrap gap-3">
          <Link href="/assembly" className="btn btn-primary">
            View projects
          </Link>
          <Link href="/contact" className="btn">
            Get in touch
          </Link>
        </p>
      </section>
      <section aria-labelledby="h-featured" className="flex flex-col gap-4">
        <h2 id="h-featured" className="section-title">
          Featured work
        </h2>
        <ul className="grid gap-5 sm:grid-cols-2">
          {featured.map((p) => (
            <ProjectCard key={p.slug} p={p} heading="h3" />
          ))}
        </ul>
      </section>
    </>
  );
}

export function ProjectsPage() {
  return (
    <section aria-labelledby="h-projects" className="flex flex-col gap-6">
      <h1 id="h-projects" className="page-title">
        Projects
      </h1>
      <p className="max-w-2xl text-ink/85">
        Software built from real problems at the laboratory bench.
      </p>
      <ul className="grid gap-5 sm:grid-cols-2">
        {projects.map((p) => (
          <ProjectCard key={p.slug} p={p} />
        ))}
      </ul>
    </section>
  );
}

export function ProjectPage({ project: p }: { project: Project }) {
  const i = projects.indexOf(p);
  const prev = projects[(i - 1 + projects.length) % projects.length]!;
  const next = projects[(i + 1) % projects.length]!;
  return (
    <article aria-labelledby="h-project" className="flex flex-col gap-6">
      <p>
        <Link href="/assembly">← All projects</Link>
      </p>
      <header className="flex flex-col gap-2">
        <p className="eyebrow">
          {p.code} · {p.year} · {p.role}
        </p>
        <h1 id="h-project" className="page-title">
          {p.title}
        </h1>
        <p className="text-lg text-ink">{p.tagline}</p>
      </header>
      <Picture media={p.media.cover} eager className="w-full border border-graphite" />
      {p.media.gallery.length > 0 && (
        <ul className="gallery" aria-label={`${p.title} screenshots`}>
          {p.media.gallery.map((m) => (
            <li key={m.src}>
              <Picture media={m} className="border border-graphite" />
            </li>
          ))}
        </ul>
      )}
      <Chips items={p.stack} label="Stack" />
      <div className="grid gap-4 md:grid-cols-3">
        {(['problem', 'solution', 'result'] as const).map((k) => (
          <section key={k} className="card flex flex-col gap-2" aria-labelledby={`h-${k}`}>
            <h2 id={`h-${k}`} className="section-title">
              {k}
            </h2>
            <p className="text-ink/90">{p.caseStudy[k]}</p>
          </section>
        ))}
      </div>
      {(p.links.live || p.links.repo) && (
        <p className="flex flex-wrap gap-3">
          {p.links.live && (
            <External href={p.links.live} className="btn btn-primary">
              Live site ↗
            </External>
          )}
          {p.links.repo && (
            <External href={p.links.repo} className="btn">
              Source code ↗
            </External>
          )}
        </p>
      )}
      <nav
        aria-label="More projects"
        className="flex justify-between gap-4 border-t border-graphite pt-4"
      >
        <Link href={`/projects/${prev.slug}`}>← {prev.title}</Link>
        <Link href={`/projects/${next.slug}`}>{next.title} →</Link>
      </nav>
    </article>
  );
}

export function SkillsPage() {
  return (
    <section aria-labelledby="h-skills" className="flex flex-col gap-6">
      <h1 id="h-skills" className="page-title">
        Skills
      </h1>
      <div className="grid gap-5 sm:grid-cols-2">
        {skillGroups.map((g) => (
          <section key={g.id} className="card flex flex-col gap-3" aria-labelledby={`h-${g.id}`}>
            <h2 id={`h-${g.id}`} className="section-title">
              {g.label}
            </h2>
            <Chips items={g.skills} label={`${g.label} skills`} />
          </section>
        ))}
      </div>
    </section>
  );
}

export function AboutPage() {
  return (
    <section aria-labelledby="h-about" className="flex flex-col gap-6">
      <h1 id="h-about" className="page-title">
        About
      </h1>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
        {profile.headshot && <Picture media={profile.headshot} eager className="headshot" />}
        <p className="max-w-2xl text-lg text-ink">{profile.bio}</p>
      </div>
      <h2 className="section-title">Timeline</h2>
      <ol className="timeline flex flex-col gap-6">
        {timeline.map((t) => (
          <li key={t.id} className={`timeline-item kind-${t.kind}`}>
            <p className="eyebrow">
              {t.kind} · {t.start}
              {t.end ? ` – ${t.end}` : t.kind === 'work' ? ' – present' : ''}
            </p>
            <h3 className="text-lg text-white">{t.title}</h3>
            <p className="text-sm text-gold">
              {t.org}, {t.place}
            </p>
            <ul className="mt-1 list-disc pl-5 text-sm text-ink/90">
              {t.points.map((pt) => (
                <li key={pt}>{pt}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function ContactPage() {
  return (
    <section aria-labelledby="h-contact" className="flex flex-col gap-6">
      <h1 id="h-contact" className="page-title">
        Contact
      </h1>
      <p className="max-w-2xl text-lg text-ink">
        Based in {profile.location}. {profile.availability}
      </p>
      <ul className="grid gap-4 sm:grid-cols-3">
        {channels.map((c) => (
          <li key={c.id} className="card flex flex-col gap-2">
            <h2 className="section-title">{c.label}</h2>
            <p className="font-mono text-sm break-all text-ink">{c.value}</p>
            <External href={c.href} className="btn btn-primary mt-auto self-start">
              {c.action}
            </External>
          </li>
        ))}
      </ul>
    </section>
  );
}
