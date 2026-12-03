import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import glsl from 'vite-plugin-glsl';

/**
 * `vite preview` falls back to the root index.html for /skills etc. Serve the
 * prerendered dist/<path>/index.html instead, like Vercel's cleanUrls does.
 */
function cleanUrls(): Plugin {
  return {
    name: 'forge:clean-urls',
    configurePreviewServer(server) {
      const outDir = server.config.build.outDir;
      const base = server.config.base.replace(/\/+$/, '');
      server.middlewares.use((req, _res, next) => {
        const full = (req.url ?? '/').split('?')[0]!;
        // Look up the file without the base, but keep the base in the rewritten URL.
        const path = base && full.startsWith(base) ? full.slice(base.length) || '/' : full;
        if (path !== '/' && !path.includes('.') && existsSync(join(outDir, path, 'index.html'))) {
          req.url = `${full.replace(/\/$/, '')}/index.html`;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  // GitHub Pages serves the site from /portfolio/; BASE_PATH is set by the deploy workflow.
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss(), glsl({ minify: true }), cleanUrls()],
  build: { target: 'es2022' },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
});
