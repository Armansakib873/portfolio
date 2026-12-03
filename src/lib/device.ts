/** Device capability detection and the static first-guess quality tier. */

export type Tier = 'high' | 'medium' | 'low' | 'fallback';

export interface Capabilities {
  webgl2: boolean;
  /** Float render targets (EXT_color_buffer_float). Needed for the GPGPU particle sim. */
  floatRT: boolean;
  gpu: string;
  touch: boolean;
  smallScreen: boolean;
  cores: number;
  memoryGB: number | null;
  reducedMotion: boolean;
  reducedData: boolean;
}

let cached: Capabilities | null = null;

export function detectCapabilities(): Capabilities {
  if (cached) return cached;
  let webgl2 = false;
  let floatRT = false;
  let gpu = 'unknown';
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (gl) {
      webgl2 = true;
      floatRT = !!gl.getExtension('EXT_color_buffer_float');
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) gpu = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL));
      // Free the probe context right away; browsers cap live contexts.
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    webgl2 = false;
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  cached = {
    webgl2,
    floatRT,
    gpu,
    touch: matchMedia('(pointer: coarse)').matches,
    smallScreen: Math.min(screen.width, screen.height) < 600,
    cores: navigator.hardwareConcurrency || 4,
    memoryGB: nav.deviceMemory ?? null,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    reducedData: matchMedia('(prefers-reduced-data: reduce)').matches,
  };
  return cached;
}

/** First guess only; the boot benchmark (Phase 3) refines it. */
export function guessTier(c: Capabilities): Tier {
  if (!c.webgl2) return 'fallback';
  if (c.touch || c.smallScreen) return 'low';
  const software = /swiftshader|llvmpipe|software/i.test(c.gpu);
  if (software) return 'low';
  const discrete = /nvidia|geforce|rtx|radeon rx|apple m\d (pro|max|ultra)/i.test(c.gpu);
  if (discrete && c.cores >= 8 && (c.memoryGB ?? 8) >= 8) return 'high';
  return 'medium';
}

export const TIER_SETTINGS: Record<
  Exclude<Tier, 'fallback'>,
  { dpr: number; particles: number }
> = {
  high: { dpr: 2, particles: 384 * 384 },
  medium: { dpr: 1.5, particles: 256 * 256 },
  low: { dpr: 1, particles: 128 * 128 },
};

export function prefersReducedMotion(): boolean {
  return (
    typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
