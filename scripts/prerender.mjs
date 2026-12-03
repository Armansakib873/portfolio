// Build step: render every route's content layer to static HTML so each URL
// is crawlable and readable with JavaScript disabled. Also writes sitemap.xml
// and robots.txt. Runs after `vite build` and the SSR build.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const ssrDir = join(root, 'dist-ssr');

const { render, paths, siteUrl } = await import(
  pathToFileURL(join(ssrDir, 'entry-server.js')).href
);
const template = readFileSync(join(dist, 'index.html'), 'utf8');

if (!template.includes('<!--app-html-->') || !template.includes('<!--app-head-->')) {
  throw new Error('index.html is missing the <!--app-html--> or <!--app-head--> placeholder');
}

for (const path of paths) {
  const { html, head } = render(path);
  const page = template.replace('<!--app-head-->', head).replace('<!--app-html-->', html);
  const file = path === '/' ? join(dist, 'index.html') : join(dist, path.slice(1), 'index.html');
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, page);
  console.log(`prerendered ${path}`);
}

// GitHub Pages has no rewrites: unknown paths get 404.html. Serve the shell
// (home content); the client sees the route mismatch and renders the right page.
{
  const { html, head } = render('/');
  writeFileSync(
    join(dist, '404.html'),
    template.replace('<!--app-head-->', head).replace('<!--app-html-->', html),
  );
}

const today = new Date().toISOString().slice(0, 10);
const urls = paths
  .map((p) => `  <url><loc>${siteUrl}${p === '/' ? '' : p}</loc><lastmod>${today}</lastmod></url>`)
  .join('\n');
writeFileSync(
  join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
);
writeFileSync(
  join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`,
);

rmSync(ssrDir, { recursive: true, force: true });
console.log(`prerender done: ${paths.length} routes`);
