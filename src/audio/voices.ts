/**
 * Synth recipes. Each one-shot builds a tiny node graph, schedules envelopes
 * on the audio clock and lets the nodes be garbage-collected after stopping.
 */
import { audio } from './engine';

function out(): { ctx: AudioContext; dest: GainNode } | null {
  if (!audio.live || !audio.ctx || !audio.master) return null;
  return { ctx: audio.ctx, dest: audio.master };
}

/** Attack/decay envelope on a fresh gain node. */
function env(ctx: AudioContext, dest: AudioNode, peak: number, attack: number, decay: number) {
  const g = ctx.createGain();
  const t = ctx.currentTime;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(dest);
  return g;
}

function noiseSource(ctx: AudioContext): AudioBufferSourceNode {
  const src = ctx.createBufferSource();
  src.buffer = audio.noise;
  src.loop = true;
  return src;
}

/** Short UI tick: hover/select. */
export function blip(pitch = 1): void {
  const o = out();
  if (!o) return;
  const { ctx, dest } = o;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  const t = ctx.currentTime;
  osc.frequency.setValueAtTime(880 * pitch, t);
  osc.frequency.exponentialRampToValueAtTime(1320 * pitch, t + 0.05);
  osc.connect(env(ctx, dest, 0.045, 0.004, 0.07));
  osc.start(t);
  osc.stop(t + 0.1);
}

/** Core pulse: falling sine + sub thump + a breath of filtered noise. */
export function pulse(strength = 1): void {
  const o = out();
  if (!o) return;
  const { ctx, dest } = o;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(190, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.9);
  osc.connect(env(ctx, dest, 0.32 * strength, 0.01, 1.1));
  osc.start(t);
  osc.stop(t + 1.2);
  const sub = ctx.createOscillator();
  sub.frequency.value = 48;
  sub.connect(env(ctx, dest, 0.25 * strength, 0.005, 0.5));
  sub.start(t);
  sub.stop(t + 0.6);
  const n = noiseSource(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'lowpass';
  bp.frequency.setValueAtTime(1800, t);
  bp.frequency.exponentialRampToValueAtTime(200, t + 0.8);
  n.connect(bp).connect(env(ctx, dest, 0.06 * strength, 0.01, 0.8));
  n.start(t);
  n.stop(t + 0.9);
}

/** Transit whoosh: band-passed noise sweeping up then down over `duration`. */
export function whoosh(duration = 1.9): void {
  const o = out();
  if (!o) return;
  const { ctx, dest } = o;
  const t = ctx.currentTime;
  const n = noiseSource(ctx);
  const bp = ctx.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 1.4;
  bp.frequency.setValueAtTime(260, t);
  bp.frequency.exponentialRampToValueAtTime(2400, t + duration * 0.5);
  bp.frequency.exponentialRampToValueAtTime(320, t + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.16, t + duration * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  n.connect(bp).connect(g).connect(dest);
  n.start(t);
  n.stop(t + duration + 0.05);
}

/** Two-note chime: build complete / transmit. */
export function chime(up = true): void {
  const o = out();
  if (!o) return;
  const { ctx, dest } = o;
  const notes = up ? [660, 990] : [990, 660];
  notes.forEach((f, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    const t = ctx.currentTime + i * 0.09;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.65);
  });
}
