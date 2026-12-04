// Generates the 1200×630 social-card PNGs in public/og/ (one per route).
// Run manually after content changes: `pnpm og`. Uses Playwright with the
// installed Edge (set PW_CHANNEL=chromium elsewhere); output is committed.
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ssr = join(root, 'dist-og');
const out = join(root, 'public', 'og');
const { ogCards, wordmark } = await import(pathToFileURL(join(ssr, 'entry-server.js')).href);

const font = (pkg, file) =>
  readFileSync(join(root, 'node_modules', '@fontsource', pkg, 'files', file)).toString('base64');
const orbitron = font('orbitron', 'orbitron-latin-600-normal.woff2');
const mono = font('jetbrains-mono', 'jetbrains-mono-latin-400-normal.woff2');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const page = (c) => `<!doctype html><html><head><style>
@font-face { font-family: Orbitron; src: url(data:font/woff2;base64,${orbitron}); font-weight: 600; }
@font-face { font-family: Mono; src: url(data:font/woff2;base64,${mono}); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; color: #d6e4f0;
  background: radial-gradient(circle at 78% 42%, #0f2a38 0%, #05080f 55%); font-family: Mono; }
.grid { position: absolute; inset: 0; opacity: .5;
  background: repeating-linear-gradient(0deg, transparent 0 59px, #10232e 59px 60px),
              repeating-linear-gradient(90deg, transparent 0 59px, #10232e 59px 60px); }
.core { position: absolute; right: 120px; top: 135px; width: 360px; height: 360px; }
.core div { position: absolute; inset: 0; border-radius: 50%; border: 3px solid #4debff;
  box-shadow: 0 0 30px #4debff88, inset 0 0 30px #4debff44; }
.core .r2 { inset: 45px; transform: rotateX(65deg); border-color: #ffb347; box-shadow: 0 0 24px #ffb34788; }
.core .r3 { inset: 25px; transform: rotateY(65deg); }
.core .orb { inset: 130px; background: radial-gradient(circle, #fff 0%, #4debff 45%, #4debff00 72%); border: 0; }
.text { position: absolute; left: 80px; top: 90px; width: 640px; display: flex; flex-direction: column; gap: 26px; }
.wm { color: #4debff; letter-spacing: .3em; font-size: 22px; }
.eyebrow { color: #ffb347; letter-spacing: .18em; font-size: 22px; text-transform: uppercase; }
h1 { font-family: Orbitron; font-weight: 600; font-size: 76px; line-height: 1.05; color: #fff; }
p { font-size: 28px; line-height: 1.4; color: #c4d4e2; }
.corner { position: absolute; width: 40px; height: 40px; border-color: #4debff; border-style: solid; }
</style></head><body><div class="grid"></div>
<div class="core"><div></div><div class="r2"></div><div class="r3"></div><div class="orb"></div></div>
<div class="corner" style="left:30px;top:30px;border-width:3px 0 0 3px"></div>
<div class="corner" style="right:30px;bottom:30px;border-width:0 3px 3px 0"></div>
<div class="text"><span class="wm">${esc(wordmark)}</span><span class="eyebrow">${esc(c.eyebrow)}</span>
<h1>${esc(c.title)}</h1><p>${esc(c.subtitle)}</p></div></body></html>`;

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of ogCards()) {
  await tab.setContent(page(c));
  await tab.evaluate(() => document.fonts.ready);
  await tab.screenshot({ path: join(out, `${c.key}.png`) });
  console.log(`og/${c.key}.png`);
}
await browser.close();
rmSync(ssr, { recursive: true, force: true });
