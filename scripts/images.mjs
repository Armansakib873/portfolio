// Resize + convert images to WebP for public/media (keeps transfer budgets).
// Usage: node scripts/images.mjs <input> <output.webp> [maxWidth=1600] [quality=0.82]
// Uses the installed Edge through Playwright (no image library dependency).
import { readFileSync, writeFileSync } from 'node:fs';
import { extname } from 'node:path';
import { chromium } from '@playwright/test';

const [input, output, maxWidth = '1600', quality = '0.82'] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: node scripts/images.mjs <input> <output.webp> [maxWidth] [quality]');
  process.exit(1);
}
const type = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp' }[
  extname(input).toLowerCase()
];
const src = `data:${type};base64,${readFileSync(input).toString('base64')}`;

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? 'msedge' });
const page = await browser.newPage();
const result = await page.evaluate(
  async ({ src, maxWidth, quality }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const scale = Math.min(1, maxWidth / img.naturalWidth);
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return { data: c.toDataURL('image/webp', quality), w, h };
  },
  { src, maxWidth: Number(maxWidth), quality: Number(quality) },
);
await browser.close();
writeFileSync(output, Buffer.from(result.data.split(',')[1], 'base64'));
console.log(`${output}  ${result.w}×${result.h}`);
