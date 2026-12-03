/**
 * Main-thread text rasterizer: draws text on a 2D canvas (where the page's
 * web fonts are available) and returns the filled pixels as world-space x,y
 * pairs, centered on the origin.
 */
export async function rasterizeText(
  text: string,
  worldWidth: number,
  font = '600 140px Orbitron',
): Promise<{ points: Float32Array; pixel: number }> {
  try {
    await document.fonts.load(font);
  } catch {
    /* fall back to whatever font is available */
  }
  const measure = document.createElement('canvas').getContext('2d')!;
  measure.font = font;
  const w = Math.ceil(measure.measureText(text).width) + 20;
  const h = Math.ceil(parseFloat(/(\d+)px/.exec(font)?.[1] ?? '140') * 1.45);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.font = font;
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2);

  const data = ctx.getImageData(0, 0, w, h).data;
  const pixel = worldWidth / w;
  const out: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3]! > 128) out.push((x - w / 2) * pixel, (h / 2 - y) * pixel);
    }
  }
  return { points: new Float32Array(out), pixel };
}
