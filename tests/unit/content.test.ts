import { describe, expect, it } from 'vitest';
import { profile } from '../../src/content/profile';
import { projects } from '../../src/content/projects';
import { skillGroups } from '../../src/content/skills';
import { timeline } from '../../src/content/timeline';

describe('content', () => {
  it('project slugs are unique and URL-safe', () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
  });

  it('project codes are sequential PROJ_01..', () => {
    projects.forEach((p, i) => expect(p.code).toBe(`PROJ_${String(i + 1).padStart(2, '0')}`));
  });

  it('every image has alt text', () => {
    for (const p of projects) {
      for (const m of [p.media.cover, ...p.media.gallery])
        expect(m.alt.trim().length).toBeGreaterThan(3);
    }
  });

  it('accents are hex colors', () => {
    for (const p of projects) expect(p.accent).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('manifesto is at most 40 words', () => {
    expect(profile.manifesto.split(/\s+/).length).toBeLessThanOrEqual(40);
  });

  it('has 3-5 projects, skills and 4-8 timeline entries', () => {
    expect(projects.length).toBeGreaterThanOrEqual(3);
    expect(projects.length).toBeLessThanOrEqual(5);
    expect(skillGroups.length).toBeGreaterThan(0);
    expect(timeline.length).toBeGreaterThanOrEqual(4);
    expect(timeline.length).toBeLessThanOrEqual(8);
  });
});

describe('contact channels', async () => {
  const { channels } = await import('../../src/content/contact');
  it('have unique ids and usable links', () => {
    expect(new Set(channels.map((c) => c.id)).size).toBe(channels.length);
    for (const c of channels) expect(c.href).toMatch(/^(mailto:|https:\/\/)/);
  });
});
