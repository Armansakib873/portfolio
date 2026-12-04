import { describe, expect, it } from 'vitest';
import { getMeta, jsonLd, ogKey, renderHead } from '../../src/app/meta';
import { allPaths, parsePath } from '../../src/app/routes';

describe('page metadata', () => {
  const routes = allPaths().map(parsePath);

  it('every route has a unique title and description of sensible length', () => {
    const titles = new Set(routes.map((r) => getMeta(r).title));
    expect(titles.size).toBe(routes.length);
    for (const r of routes) {
      const d = getMeta(r).description;
      expect(d.length).toBeGreaterThan(50);
    }
  });

  it('social image keys are unique per route', () => {
    expect(new Set(routes.map(ogKey)).size).toBe(routes.length);
  });

  it('project pages carry SoftwareSourceCode JSON-LD', () => {
    const ld = jsonLd(parsePath('/projects/labgenie')) as { '@type': string }[];
    expect(ld.map((o) => o['@type'])).toEqual(['Person', 'SoftwareSourceCode']);
  });

  it('head output escapes content and never closes its JSON-LD script early', () => {
    const head = renderHead(parsePath('/'));
    expect(head).toContain('og:image');
    const scripts = head.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) ?? [];
    expect(scripts.length).toBe(1);
    for (const s of scripts) {
      const json = s.replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '');
      expect(() => JSON.parse(json)).not.toThrow();
    }
  });
});
