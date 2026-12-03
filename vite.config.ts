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
      server.middlewares.use((req, _res, next) => {
        const path = (req.url ?? '/').split('?')[0]!;
        if (path !== '/' && !path.includes('.') && existsSync(join(outDir, path, 'index.html'))) {
          req.url = `${path.replace(/\/$/, '')}/index.html`;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), glsl({ minify: true }), cleanUrls()],
  build: { target: 'es2022' },
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
});
