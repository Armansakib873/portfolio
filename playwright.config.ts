import { defineConfig } from '@playwright/test';

// Smoke tests run against the production build (prerendered pages included).
// BASE_PATH=/portfolio/ runs them exactly as GitHub Pages serves the site.
const base = process.env.BASE_PATH ?? '/';
const origin = 'http://localhost:4174';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: origin + base,
    viewport: { width: 1280, height: 720 },
    // Installed Edge by default (always present on Windows); set PW_CHANNEL=chromium in CI.
    channel: process.env.PW_CHANNEL ?? 'msedge',
    launchOptions: {
      // Software WebGL fallback so the suite also runs on machines/CI without a GPU.
      args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: {
    command: 'pnpm build && pnpm preview --port 4174 --strictPort',
    url: origin + base,
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
