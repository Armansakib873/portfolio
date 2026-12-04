/**
 * Continuous layers: the lab hum (always on while sound is on) and the arm
 * servo whine (follows how fast the robotic arms' joints are moving).
 */
import { audio } from './engine';

interface Bed {
  set(level: number): void;
  stop(): void;
}

/** Two detuned low sines + slow-filtered noise, breathing with an LFO. */
export function startHum(): Bed | null {
  const { ctx, master, noise } = audio;
  if (!ctx || !master || !noise) return null;
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.gain.setTargetAtTime(0.09, ctx.currentTime, 1.2);
  bus.connect(master);
  const oscs = [55, 55.6, 110.3].map((f, i) => {
    const o = ctx.createOscillator();
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.value = i === 2 ? 0.25 : 0.6;
    o.connect(g).connect(bus);
    o.start();
    return o;
  });
  const n = ctx.createBufferSource();
  n.buffer = noise;
  n.loop = true;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 380;
  const ng = ctx.createGain();
  ng.gain.value = 0.18;
  n.connect(lp).connect(ng).connect(bus);
  n.start();
  // LFO slowly opens and closes the noise filter.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.08;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 160;
  lfo.connect(lfoGain).connect(lp.frequency);
  lfo.start();
  return {
    set(level) {
      bus.gain.setTargetAtTime(0.09 * level, ctx.currentTime, 0.3);
    },
    stop() {
      bus.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
      const at = ctx.currentTime + 1;
      for (const o of [...oscs, lfo]) o.stop(at);
      n.stop(at);
    },
  };
}

/** Filtered sawtooth whose pitch and level follow servo speed (0..1). */
export function startServo(): Bed | null {
  const { ctx, master } = audio;
  if (!ctx || !master) return null;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = 90;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = 0;
  osc.connect(lp).connect(g).connect(master);
  osc.start();
  return {
    set(level) {
      const t = ctx.currentTime;
      osc.frequency.setTargetAtTime(90 + level * 260, t, 0.05);
      g.gain.setTargetAtTime(Math.min(0.035, level * 0.05), t, 0.05);
    },
    stop() {
      g.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      osc.stop(ctx.currentTime + 0.5);
    },
  };
}
